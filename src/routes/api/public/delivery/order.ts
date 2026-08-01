import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { randomBytes } from "crypto";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  sendTelegramMessageWithKeyboard,
  type InlineKeyboard,
} from "@/lib/telegram.server";

const GENERIC_ERR = "حدث خطأ، يرجى المحاولة لاحقاً";

function newToken() {
  return randomBytes(12).toString("hex");
}

const SubmitDeliverySchema = z.object({
  token: z.string().min(8).max(128),
  customer_name: z.string().trim().min(1).max(100),
  customer_phone: z.string().trim().min(4).max(40),
  customer_address: z.string().trim().min(3).max(500),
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

  const parsed = SubmitDeliverySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.message }, { status: 400 });
  }
  const data = parsed.data;

  const { data: rest, error: rErr } = await supabaseAdmin
    .from("restaurants")
    .select("id, name, delivery_enabled, telegram_chat_id, telegram_bot_token")
    .eq("delivery_token", data.token)
    .maybeSingle();
  if (rErr) {
    console.error("[delivery/order] restaurant lookup", rErr);
    return Response.json({ error: GENERIC_ERR }, { status: 500 });
  }
  if (!rest || !rest.delivery_enabled) {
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

  const { data: dailyNum } = await supabaseAdmin.rpc("assign_daily_number", {
    _restaurant_id: rest.id,
  });
  const { data: order, error: oErr } = await supabaseAdmin
    .from("orders")
    .insert({
      restaurant_id: rest.id,
      table_id: null,
      total,
      status: "new",
      acknowledged: false,
      notes: data.notes?.trim() ? data.notes.trim() : null,
      order_type: "delivery",
      customer_name: data.customer_name.trim(),
      customer_phone: data.customer_phone.trim(),
      customer_address: data.customer_address.trim(),
      daily_number: (dailyNum as number | null) ?? null,
    })
    .select("id, daily_number")
    .single();
  if (oErr || !order) {
    if (oErr) console.error("[delivery/order] insert order", oErr);
    return Response.json({ error: "تعذّر إنشاء الطلب" }, { status: 500 });
  }

  const { error: oiErr } = await supabaseAdmin
    .from("order_items")
    .insert(orderItemsPayload.map((p) => ({ ...p, order_id: order.id })));
  if (oiErr) {
    await supabaseAdmin.from("orders").delete().eq("id", order.id);
    return Response.json({ error: "تعذّر إنشاء الطلب" }, { status: 500 });
  }

  // Telegram notifications
  await (async () => {
    try {
      const orderNum = order.daily_number != null
        ? String(order.daily_number).padStart(3, "0")
        : order.id.replace(/-/g, "").slice(-6).toUpperCase();
      const itemsList = orderItemsPayload
        .map((p) => `• ${p.name_snapshot} × ${p.quantity}`)
        .join("\n");
      const notesLine = data.notes?.trim()
        ? `\n📝 <b>ملاحظة:</b> ${data.notes.trim()}`
        : "";
      const text =
        `🛵 <b>طلب توصيل جديد!</b>\n` +
        `🏷️ <b>${rest.name}</b>\n` +
        `🔢 رقم الطلب: <code>#${orderNum}</code>\n\n` +
        `🍽️ <b>الطلب:</b>\n${itemsList}\n\n` +
        `📍 <b>مكان التوصيل:</b> ${data.customer_address}\n\n` +
        `💰 <b>المجموع:</b> ${total.toLocaleString("fr-DZ")} دج\n\n` +
        `🔒 <i>اسم العميل ورقم هاتفه يظهران بعد استلام الطلب.</i>` +
        notesLine;

      const { data: drivers } = await supabaseAdmin
        .from("delivery_drivers")
        .select("telegram_chat_id")
        .eq("restaurant_id", rest.id)
        .eq("is_active", true)
        .not("telegram_chat_id", "is", null);

      const chatIds = new Set<number>();
      for (const d of drivers ?? []) {
        if (d.telegram_chat_id != null) chatIds.add(Number(d.telegram_chat_id));
      }
      if (rest.telegram_chat_id) chatIds.add(Number(rest.telegram_chat_id));

      if (chatIds.size === 0) return;

      const keyboard: InlineKeyboard = {
        inline_keyboard: [
          [{ text: "🛵 استلام الطلب", callback_data: `claim:${order.id}` }],
        ],
      };

      const botToken = (rest as any).telegram_bot_token as string | null;
      await Promise.all(
        Array.from(chatIds).map(async (chatId) => {
          try {
            const sent = await sendTelegramMessageWithKeyboard(chatId, text, keyboard, { botToken });
            await supabaseAdmin.from("order_telegram_messages").insert({
              order_id: order.id,
              chat_id: chatId,
              message_id: sent.message_id,
              kind: "new_order",
            });
          } catch (err) {
            console.error("[telegram notify driver]", chatId, err);
          }
        }),
      );
    } catch (err) {
      console.error("[telegram broadcast]", err);
    }
  })();

  return Response.json({
    order_id: order.id,
    order_number: order.daily_number != null
      ? String(order.daily_number).padStart(3, "0")
      : order.id.replace(/-/g, "").slice(-6).toUpperCase(),
    total,
  });
}

export const Route = createFileRoute("/api/public/delivery/order")({
  server: {
    handlers: {
      POST: ({ request }) => handleSubmitOrder(request),
    },
  },
});
