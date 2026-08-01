import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const GENERIC_ERR = "حدث خطأ، يرجى المحاولة لاحقاً";

const SubmitOrderSchema = z.object({
  qr_token: z.string().min(8).max(128),
  notes: z.string().trim().max(500).optional().nullable(),
  items: z
    .array(
      z.object({
        menu_item_id: z.string().uuid(),
        quantity: z.number().int().min(1).max(100),
      }),
    )
    .min(1)
    .max(50),
});

async function handleSubmitOrder(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = SubmitOrderSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.message }, { status: 400 });
  }
  const data = parsed.data;

  const { data: table, error: tErr } = await supabaseAdmin
    .from("tables")
    .select("id, restaurant_id")
    .eq("qr_token", data.qr_token)
    .maybeSingle();
  if (tErr) {
    console.error("[order] tables lookup error", tErr);
    return Response.json({ error: GENERIC_ERR }, { status: 500 });
  }
  if (!table) return Response.json({ error: "NOT_FOUND" }, { status: 404 });

  const ids = data.items.map((i) => i.menu_item_id);
  const { data: items, error: iErr } = await supabaseAdmin
    .from("menu_items")
    .select("id, name, price, is_available, restaurant_id")
    .in("id", ids);
  if (iErr) {
    console.error("[order] menu_items lookup error", iErr);
    return Response.json({ error: GENERIC_ERR }, { status: 500 });
  }
  if (!items || items.length === 0) {
    return Response.json({ error: "لا توجد أصناف" }, { status: 400 });
  }

  const byId = new Map(items.map((m) => [m.id, m]));
  let total = 0;
  const orderItemsPayload: {
    menu_item_id: string;
    name_snapshot: string;
    price_snapshot: number;
    quantity: number;
  }[] = [];

  for (const it of data.items) {
    const m = byId.get(it.menu_item_id);
    if (!m || m.restaurant_id !== table.restaurant_id || !m.is_available) {
      return Response.json({ error: "صنف غير متاح" }, { status: 400 });
    }
    const price = Number(m.price);
    total += price * it.quantity;
    orderItemsPayload.push({
      menu_item_id: m.id,
      name_snapshot: m.name,
      price_snapshot: price,
      quantity: it.quantity,
    });
  }

  const { data: dailyNum } = await supabaseAdmin.rpc("assign_daily_number", {
    _restaurant_id: table.restaurant_id,
  });
  const { data: order, error: oErr } = await supabaseAdmin
    .from("orders")
    .insert({
      restaurant_id: table.restaurant_id,
      table_id: table.id,
      total,
      status: "new",
      acknowledged: false,
      notes: data.notes?.trim() ? data.notes.trim() : null,
      daily_number: (dailyNum as number | null) ?? null,
    })
    .select("id, daily_number")
    .single();
  if (oErr || !order) {
    if (oErr) console.error("[order] insert order error", oErr);
    return Response.json({ error: "تعذّر إنشاء الطلب" }, { status: 500 });
  }

  const { error: oiErr } = await supabaseAdmin
    .from("order_items")
    .insert(orderItemsPayload.map((p) => ({ ...p, order_id: order.id })));
  if (oiErr) {
    console.error("[order] insert order_items error", oiErr);
    await supabaseAdmin.from("orders").delete().eq("id", order.id);
    return Response.json({ error: "تعذّر إنشاء الطلب" }, { status: 500 });
  }

  return Response.json({
    order_id: order.id,
    order_number: order.daily_number != null
      ? String(order.daily_number).padStart(3, "0")
      : order.id.replace(/-/g, "").slice(-6).toUpperCase(),
    daily_number: order.daily_number ?? null,
    total,
  });
}

export const Route = createFileRoute("/api/public/order/")({
  server: {
    handlers: {
      POST: ({ request }) => handleSubmitOrder(request),
    },
  },
});
