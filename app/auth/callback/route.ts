import { NextResponse } from "next/server";
import { resolveUserRole } from "@/lib/supabase/admin-auth";
import { createClient } from "@/lib/supabase/server";

function getSafeNextPath(nextParam: string | null): string | null {
  if (!nextParam || !nextParam.startsWith("/") || nextParam.startsWith("//")) {
    return null;
  }
  return nextParam;
}

function getRedirectOrigin(request: Request, origin: string): string {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const isLocalEnv = process.env.NODE_ENV === "development";
  if (!isLocalEnv && forwardedHost) {
    return `https://${forwardedHost}`;
  }
  return origin;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const safeNext = getSafeNextPath(searchParams.get("next"));
  const redirectOrigin = getRedirectOrigin(request, origin);

  if (!code) {
    return NextResponse.redirect(
      `${redirectOrigin}/login?error=auth_callback_failed`
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(
      `${redirectOrigin}/login?error=auth_callback_failed`
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(
      `${redirectOrigin}/login?error=auth_callback_failed`
    );
  }

  const resolved = await resolveUserRole(supabase, user.email);

  if (resolved.kind === "admin") {
    return NextResponse.redirect(`${redirectOrigin}${safeNext ?? "/admin"}`);
  }

  if (resolved.kind === "leader") {
    await supabase
      .from("team_leaders")
      .update({ last_login_label: "Active just now" })
      .eq("id", resolved.leader.id);

    const leaderTarget =
      safeNext && safeNext.startsWith("/team") ? safeNext : "/team";
    return NextResponse.redirect(`${redirectOrigin}${leaderTarget}`);
  }

  await supabase.auth.signOut();
  return NextResponse.redirect(
    `${redirectOrigin}/login?error=unauthorized_account`
  );
}
