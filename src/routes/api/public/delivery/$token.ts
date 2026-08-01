import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const GENERIC_ERR = "حدث خطأ، يرجى المحاولة لاحقاً";

async function handleGetMenu(request: Request, token: string): Promise<Response> {
  const { data: rest, error: rErr } = await supabaseAdmin
    .from("restaurants")
    .select("id, name, logo_url, menu_theme, delivery_enabled")
    .eq("delivery_token", token)
    .maybeSingle();
  if (rErr) {
    console.error("[delivery/menu]", rErr);
    return Response.json({ error: GENERIC_ERR }, { status: 500 });
  }
  if (!rest || !rest.delivery_enabled) {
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

  return Response.json({
    restaurant: {
      id: rest.id,
      name: rest.name,
      logo_url: rest.logo_url,
      menu_theme: rest.menu_theme,
    },
    categories: catRes.data ?? [],
    menu_items: (itemsRes.data ?? []).map((m) => ({ ...m, price: Number(m.price) })),
  });
}

export const Route = createFileRoute("/api/public/delivery/$token")({
  server: {
    handlers: {
      GET: ({ request, params }) => handleGetMenu(request, params.token),
    },
  },
});
