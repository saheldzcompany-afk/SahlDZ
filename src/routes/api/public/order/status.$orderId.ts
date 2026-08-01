import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

async function handleGetOrderStatus(
  request: Request,
  params: { orderId: string },
): Promise<Response> {
  const url = new URL(request.url);
  const qr_token = url.searchParams.get("qr_token");
  if (!qr_token) {
    return Response.json({ error: "qr_token مطلوب" }, { status: 400 });
  }

  const { data: table } = await supabaseAdmin
    .from("tables")
    .select("restaurant_id")
    .eq("qr_token", qr_token)
    .maybeSingle();
  if (!table) return Response.json(null);

  const { data: order } = await supabaseAdmin
    .from("orders")
    .select("id, status, review_due_at, restaurant_id, daily_number, total")
    .eq("id", params.orderId)
    .eq("restaurant_id", table.restaurant_id)
    .maybeSingle();
  if (!order) return Response.json(null);

  const [{ data: rest }, { data: rev }] = await Promise.all([
    supabaseAdmin
      .from("restaurants")
      .select("google_maps_review_url")
      .eq("id", order.restaurant_id)
      .maybeSingle(),
    supabaseAdmin
      .from("reviews")
      .select("id")
      .eq("order_id", order.id)
      .maybeSingle(),
  ]);

  return Response.json({
    id: order.id,
    status: order.status as string,
    review_due_at: order.review_due_at,
    google_maps_review_url: rest?.google_maps_review_url ?? null,
    restaurant_id: order.restaurant_id,
    has_review: !!rev,
    daily_number: (order as { daily_number: number | null }).daily_number ?? null,
    total: Number(order.total ?? 0),
  });
}

export const Route = createFileRoute("/api/public/order/status/$orderId")({
  server: {
    handlers: {
      GET: ({ request, params }) => handleGetOrderStatus(request, params),
    },
  },
});
