import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const GENERIC_ERR = "حدث خطأ، يرجى المحاولة لاحقاً";

async function handleGetStatus(
  request: Request,
  params: { token: string; orderId: string },
): Promise<Response> {
  const { token, orderId } = params;

  const { data: rest, error: rErr } = await supabaseAdmin
    .from("restaurants")
    .select("id")
    .eq("delivery_token", token)
    .maybeSingle();
  if (rErr) return Response.json({ error: GENERIC_ERR }, { status: 500 });
  if (!rest) return Response.json({ error: "NOT_FOUND" }, { status: 404 });

  const { data: order, error: oErr } = await supabaseAdmin
    .from("orders")
    .select("id, status, total, created_at, restaurant_id, order_type, daily_number")
    .eq("id", orderId)
    .maybeSingle();
  if (oErr) return Response.json({ error: GENERIC_ERR }, { status: 500 });
  if (!order || order.restaurant_id !== rest.id) {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  return Response.json({
    order_id: order.id,
    order_number: order.daily_number != null
      ? String(order.daily_number).padStart(3, "0")
      : order.id.replace(/-/g, "").slice(-6).toUpperCase(),
    status: order.status as string,
    total: Number(order.total),
    created_at: order.created_at as string,
  });
}

export const Route = createFileRoute("/api/public/delivery/status/$token/$orderId")({
  server: {
    handlers: {
      GET: ({ request, params }) =>
        handleGetStatus(request, { token: params.token, orderId: params.orderId }),
    },
  },
});
