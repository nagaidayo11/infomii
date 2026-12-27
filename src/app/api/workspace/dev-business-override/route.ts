import { NextResponse } from "next/server";
import { canUseDevBusinessOverride } from "@/lib/dev-business-override";
import { resolveMaxPublishedPagesByPlan } from "@/lib/plan-limits";
import { readBearerToken, requireSessionUser } from "@/lib/server/session-auth";
import { getSupabaseAdminServerClient, isSupabaseServiceRoleConfigured } from "@/lib/server/supabase-server";
import { ensureHotelSubscriptionRpc } from "@/lib/server/private-supabase-rpc";

/** Explicit development/review entitlement. Never accepts a plan from the client. */
export async function POST(request: Request) {
  if (!isSupabaseServiceRoleConfigured()) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }
  const auth = await requireSessionUser(readBearerToken(request));
  if (!auth.ok) return NextResponse.json({ error: auth.message }, { status: auth.status });
  if (!canUseDevBusinessOverride(auth.user)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  const hotelId = typeof body?.hotel_id === "string" ? body.hotel_id : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(hotelId)) {
    return NextResponse.json({ error: "Invalid workspace" }, { status: 400 });
  }
  const admin = getSupabaseAdminServerClient();
  const [owner, membership] = await Promise.all([
    admin.from("hotels").select("id").eq("id", hotelId).eq("owner_user_id", auth.user.id).maybeSingle(),
    admin.from("hotel_memberships").select("hotel_id").eq("hotel_id", hotelId).eq("user_id", auth.user.id).maybeSingle(),
  ]);
  if (owner.error || membership.error) return NextResponse.json({ error: "Workspace lookup failed" }, { status: 500 });
  if (!owner.data || !membership.data) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    await ensureHotelSubscriptionRpc(hotelId);
    // An active external billing record must be controlled by the payment provider.
    // Keep historical payment identifiers; change only entitlement fields, with conditions
    // checked atomically in the UPDATE to avoid racing a payment webhook.
    const { data, error } = await admin.from("subscriptions").update({
      plan: "business", status: "active", max_published_pages: resolveMaxPublishedPagesByPlan("business"),
      updated_at: new Date().toISOString(),
    }).eq("hotel_id", hotelId).is("billing_provider", null)
      .is("apple_original_transaction_id", null)
      .or(`current_period_end.is.null,current_period_end.lt.${new Date().toISOString()}`)
      .select("id").maybeSingle();
    if (error) throw error;
    return NextResponse.json({ applied: Boolean(data) });
  } catch {
    return NextResponse.json({ error: "Development entitlement failed" }, { status: 500 });
  }
}
