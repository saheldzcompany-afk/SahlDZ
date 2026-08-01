import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const GENERIC_ERR = "حدث خطأ، يرجى المحاولة لاحقاً";

const SubmitComplaintSchema = z.object({
  qr_token: z.string().min(8).max(128),
  type: z.string().trim().min(1).max(50),
  description: z.string().trim().min(1).max(2000),
  customer_name: z.string().trim().max(120).optional().nullable(),
  customer_phone: z.string().trim().max(40).optional().nullable(),
});

async function handleSubmitComplaint(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = SubmitComplaintSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.message }, { status: 400 });
  }
  const data = parsed.data;

  const { data: table, error: tErr } = await supabaseAdmin
    .from("tables")
    .select("restaurant_id")
    .eq("qr_token", data.qr_token)
    .maybeSingle();
  if (tErr) {
    console.error("[complaint] tables lookup error", tErr);
    return Response.json({ error: GENERIC_ERR }, { status: 500 });
  }
  if (!table) return Response.json({ error: "NOT_FOUND" }, { status: 404 });

  const { error } = await supabaseAdmin.from("complaints").insert({
    restaurant_id: table.restaurant_id,
    type: data.type,
    description: data.description,
    customer_name: data.customer_name?.trim() || null,
    customer_phone: data.customer_phone?.trim() || null,
  });
  if (error) {
    console.error("[complaint] insert error", error);
    return Response.json({ error: GENERIC_ERR }, { status: 500 });
  }
  return Response.json({ ok: true });
}

export const Route = createFileRoute("/api/public/complaint/")({
  server: {
    handlers: {
      POST: ({ request }) => handleSubmitComplaint(request),
    },
  },
});
