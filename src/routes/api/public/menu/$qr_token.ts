import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

async function handleGetMenuByQr(
  request: Request,
  params: { qr_token: string },
): Promise<Response> {
  const { qr_token } = params;

  const { data: table, error: tErr } = await supabaseAdmin
    .from("tables")
    .select("id, table_number, restaurant_id")
    .eq("qr_token", qr_token)
    .maybeSingle();

  if (tErr) {
    console.error("[menu/qr] tables error", tErr);
    return Response.json({ error: "حدث خطأ، يرجى المحاولة لاحقاً" }, { status: 500 });
  }
  if (!table) return Response.json({ error: "NOT_FOUND" }, { status: 404 });

  const [restRes, catRes, itemsRes] = await Promise.all([
    supabaseAdmin
      .from("restaurants")
      .select(
        "id, name, logo_url, menu_theme, cover_image_url, cover_video_url, cover_type, tagline, splash_description, features, instagram_url, facebook_url, whatsapp_number, brand_color, splash_enabled, splash_always_show",
      )
      .eq("id", table.restaurant_id)
      .maybeSingle(),
    supabaseAdmin
      .from("categories")
      .select("id, name, display_order")
      .eq("restaurant_id", table.restaurant_id)
      .order("display_order", { ascending: true }),
    supabaseAdmin
      .from("menu_items")
      .select("id, name, description, price, image_url, category_id, is_available")
      .eq("restaurant_id", table.restaurant_id)
      .eq("is_available", true),
  ]);

  if (restRes.error || catRes.error || itemsRes.error) {
    console.error("[menu/qr] fetch error", {
      rest: restRes.error,
      cat: catRes.error,
      items: itemsRes.error,
    });
    return Response.json({ error: "حدث خطأ، يرجى المحاولة لاحقاً" }, { status: 500 });
  }
  if (!restRes.data) return Response.json({ error: "NOT_FOUND" }, { status: 404 });

  let rating_avg: number | null = null;
  let rating_count = 0;
  try {
    const { data: reviews } = await supabaseAdmin
      .from("reviews")
      .select("rating")
      .eq("restaurant_id", table.restaurant_id);
    if (reviews && reviews.length > 0) {
      rating_count = reviews.length;
      rating_avg =
        reviews.reduce((s, r) => s + Number(r.rating || 0), 0) / reviews.length;
    }
  } catch {
    // ignore
  }

  const r = restRes.data as Record<string, unknown>;
  const features = Array.isArray(r.features)
    ? (r.features as { icon: string; text: string }[])
    : [];

  return Response.json({
    restaurant: {
      id: String(r.id),
      name: String(r.name),
      logo_url: (r.logo_url as string | null) ?? null,
      menu_theme: (r.menu_theme as string | null) ?? null,
      splash: {
        splash_enabled: (r.splash_enabled as boolean | null) ?? true,
        splash_always_show: (r.splash_always_show as boolean | null) ?? false,
        cover_image_url: (r.cover_image_url as string | null) ?? null,
        cover_video_url: (r.cover_video_url as string | null) ?? null,
        cover_type: (r.cover_type as string | null) ?? "image",
        tagline: (r.tagline as string | null) ?? null,
        description: (r.splash_description as string | null) ?? null,
        features,
        instagram_url: (r.instagram_url as string | null) ?? null,
        facebook_url: (r.facebook_url as string | null) ?? null,
        whatsapp_number: (r.whatsapp_number as string | null) ?? null,
        brand_color: (r.brand_color as string | null) ?? null,
        rating_avg,
        rating_count,
      },
    },
    table: { id: table.id, table_number: table.table_number },
    categories: catRes.data ?? [],
    menu_items: (itemsRes.data ?? []).map((m) => ({
      ...m,
      price: Number(m.price),
    })),
  });
}

export const Route = createFileRoute("/api/public/menu/$qr_token")({
  server: {
    handlers: {
      GET: ({ request, params }) => handleGetMenuByQr(request, params),
    },
  },
});
