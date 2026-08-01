import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const GENERIC_ERR = "حدث خطأ، يرجى المحاولة لاحقاً";

const SubmitTakeawaySchema = z.object({
  token: z.string().min(8).max(128),
  customer_name: z.string().trim().min(1).max(100),
  customer_phone: z.string().trim().min(4).max(40),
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

  const parsed = SubmitTakeawaySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.message }, { status: 400 });
  }
  const data = parsed.data;

  const { data: rest, error: rErr } = await supabaseAdmin
    .from("restaurants")
    .select("id, name, takeaway_enabled")
    .eq("takeaway_token", data.token)
    .maybeSingle();
  if (rErr) {
    console.error("[takeaway/order] restaurant lookup", rErr);
    return Response.json({ error: GENERIC_ERR }, { status: 500 });
  }
  if (!rest || !rest.takeaway_enabled) {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const ids = data.items.map((i) => i.menu_item_id);
  const { data: items, error: iErr } = await supabaseAdmin
    .from("menu_items")
    .select("id, name, price, is_available, restaurant_id")
    .in("id", ids);
  if (iErr) return Response.json({ error: GENERIC_ERR }, { status: 500 });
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
    if (!m || m.restaurant_id !== rest.id || !m.is_available) {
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

  const { data: dailyNum, error: dnErr } = await supabaseAdmin.rpc(
    "assign_daily_number",
    { _restaurant_id: rest.id },
  );
  if (dnErr) {
    console.error("[takeaway/order] assign_daily_number", dnErr);
    return Response.json({ error: GENERIC_ERR }, { status: 500 });
  }

  const { data: order, error: oErr } = await supabaseAdmin
    .from("orders")
    .insert({
      restaurant_id: rest.id,
      table_id: null,
      total,
      status: "new",
      acknowledged: false,
      notes: data.notes?.trim() ? data.notes.trim() : null,
      order_type: "takeaway",
      customer_name: data.customer_name.trim(),
      customer_phone: data.customer_phone.trim(),
      daily_number: dailyNum as number,
    })
    .select("id, daily_number")
    .single();
  if (oErr || !order) {
    if (oErr) console.error("[takeaway/order] insert order", oErr);
    return Response.json({ error: "تعذّر إنشاء الطلب" }, { status: 500 });
  }

  const { error: oiErr } = await supabaseAdmin
    .from("order_items")
    .insert(orderItemsPayload.map((p) => ({ ...p, order_id: order.id })));
  if (oiErr) {
    await supabaseAdmin.from("orders").delete().eq("id", order.id);
    return Response.json({ error: "تعذّر إنشاء الطلب" }, { status: 500 });
  }

  return Response.json({
    order_id: order.id,
    daily_number: order.daily_number as number,
    total,
  });
}

export const Route = createFileRoute("/api/public/takeaway/order")({
  server: {
    handlers: {
      POST: ({ request }) => handleSubmitOrder(request),
    },
  },
});
