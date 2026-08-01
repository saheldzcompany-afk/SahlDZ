import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { _genericDbError } from "@/lib/_errors.server";

const SubmitReviewSchema = z.object({
  order_id: z.string().min(1),
  qr_token: z.string().min(8).max(128),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional().nullable(),
});

async function handleSubmitReview(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = SubmitReviewSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.message }, { status: 400 });
  }
  const data = parsed.data;

  const { data: order } = await supabaseAdmin
    .from("orders")
    .select("id, status, review_due_at, restaurant_id")
    .eq("id", data.order_id)
    .maybeSingle();
  if (!order) return Response.json({ error: "الطلب غير موجود" }, { status: 404 });

  const { data: tableRow } = await supabaseAdmin
    .from("tables")
    .select("restaurant_id")
    .eq("qr_token", data.qr_token)
    .maybeSingle();
  if (!tableRow || tableRow.restaurant_id !== order.restaurant_id) {
    return Response.json({ error: "غير مصرح" }, { status: 403 });
  }

  if (order.review_due_at && new Date() < new Date(order.review_due_at as string)) {
    return Response.json({ error: "لا يمكن إرسال التقييم بعد" }, { status: 400 });
  }

  const { data: existing } = await supabaseAdmin
    .from("reviews")
    .select("id")
    .eq("order_id", data.order_id)
    .maybeSingle();
  if (existing) {
    return Response.json({ error: "تم إرسال التقييم سابقاً" }, { status: 400 });
  }

  const shouldRedirect = data.rating >= 4;

  const { error: insErr } = await supabaseAdmin.from("reviews").insert({
    order_id: data.order_id,
    restaurant_id: order.restaurant_id,
    rating: data.rating,
    comment: data.comment ?? null,
    redirected_to_google: shouldRedirect,
  });
  if (insErr) {
    return Response.json({ error: _genericDbError(insErr).message }, { status: 500 });
  }

  let googleUrl: string | null = null;
  if (shouldRedirect) {
    const { data: rest } = await supabaseAdmin
      .from("restaurants")
      .select("google_maps_review_url")
      .eq("id", order.restaurant_id)
      .maybeSingle();
    googleUrl = rest?.google_maps_review_url ?? null;
  }

  return Response.json({
    success: true,
    should_redirect: shouldRedirect,
    google_url: googleUrl,
  });
}

export const Route = createFileRoute("/api/public/review/")({
  server: {
    handlers: {
      POST: ({ request }) => handleSubmitReview(request),
    },
  },
});
