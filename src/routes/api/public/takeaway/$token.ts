import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const GENERIC_ERR = "حدث خطأ، يرجى المحاولة لاحقاً";

async function handleGetMenu(
  request: Request,
  params: { token: string },
): Promise<Response> {
  const { token } = params;

  const { data: rest, error: rErr } = await supabaseAdmin
    .from("restaurants")
    .select("id, name, logo_url, menu_theme, takeaway_enabled, cover_image_url, cover_video_url, cover_type, tagline, splash_description, features, instagram_url, facebook_url, whatsapp_number, brand_color, splash_enabled, splash_always_show")
    .eq("takeaway_token", token)
    .maybeSingle();
  if (rErr) {
    console.error("[takeaway/menu]", rErr);
    return Response.json({ error: GENERIC_ERR }, { status: 500 });
  }
  if (!rest || !rest.takeaway_enabled) {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const [catRes, itemsRes] = await Promise.all([
    supabaseAdmin
      .from("categories")
      .select("id, name, display_order")
      .eq("restaurant_id", rest.id)
      .order("display_order", { ascending: true }),
    supabaseAdmin
      .from("menu_items")
      .select("id, name, description, price, image_url, category_id, is_available")
      .eq("restaurant_id", rest.id)
      .eq("is_available", true),
  ]);
  if (catRes.error || itemsRes.error) {
    return Response.json({ error: GENERIC_ERR }, { status: 500 });
  }

  let rating_avg: number | null = null;
  let rating_count = 0;
  try {
    const { data: reviews } = await supabaseAdmin
      .from("reviews")
      .select("rating")
      .eq("restaurant_id", rest.id);
    if (reviews && reviews.length > 0) {
      rating_count = reviews.length;
      rating_avg =
        reviews.reduce((s, r) => s + Number(r.rating || 0), 0) / reviews.length;
    }
  } catch {
    // ignore
  }

  const features = Array.isArray((rest as Record<string, unknown>).features)
    ? ((rest as Record<string, unknown>).features as { icon: string; text: string }[])
    : [];

  return Response.json({
    restaurant: {
      id: rest.id,
      name: rest.name,
      logo_url: rest.logo_url,
      menu_theme: rest.menu_theme,
      splash: {
        splash_enabled: ((rest as Record<string, unknown>).splash_enabled as boolean | null) ?? true,
        splash_always_show: ((rest as Record<string, unknown>).splash_always_show as boolean | null) ?? false,
        cover_image_url: ((rest as Record<string, unknown>).cover_image_url as string | null) ?? null,
        cover_video_url: ((rest as Record<string, unknown>).cover_video_url as string | null) ?? null,
        cover_type: ((rest as Record<string, unknown>).cover_type as string | null) ?? "image",
        tagline: ((rest as Record<string, unknown>).tagline as string | null) ?? null,
        description: ((rest as Record<string, unknown>).splash_description as string | null) ?? null,
        features,
        instagram_url: ((rest as Record<string, unknown>).instagram_url as string | null) ?? null,
        facebook_url: ((rest as Record<string, unknown>).facebook_url as string | null) ?? null,
        whatsapp_number: ((rest as Record<string, unknown>).whatsapp_number as string | null) ?? null,
        brand_color: ((rest as Record<string, unknown>).brand_color as string | null) ?? null,
        rating_avg,
        rating_count,
      },
    },
    categories: catRes.data ?? [],
    menu_items: (itemsRes.data ?? []).map((m) => ({ ...m, price: Number(m.price) })),
  });
}

export const Route = createFileRoute("/api/public/takeaway/$token")({
  server: {
    handlers: {
      GET: ({ request, params }) => handleGetMenu(request, params),
    },
  },
});
