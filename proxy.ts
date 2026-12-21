import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { resolveUserRole } from "@/lib/supabase/admin-auth";
import { getSupabaseEnv } from "@/lib/supabase/env";

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const isTeamRoute = pathname === "/team" || pathname.startsWith("/team/");
  const isLoginRoute = pathname === "/login";

  if (!isAdminRoute && !isTeamRoute && !isLoginRoute) {
    return NextResponse.next({ request });
  }

  let supabaseEnv: { url: string; key: string };
  try {
    supabaseEnv = getSupabaseEnv();
  } catch (err) {
    console.error("[proxy] Supabase env missing:", err);
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });
  const supabase = createServerClient(supabaseEnv.url, supabaseEnv.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isAdminRoute) {
    if (!user) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const resolved = await resolveUserRole(supabase, user.email);
    if (resolved.kind === "leader") {
      const teamUrl = request.nextUrl.clone();
      teamUrl.pathname = "/team";
      teamUrl.search = "";
      return NextResponse.redirect(teamUrl);
    }
    if (resolved.kind === "unauthorized") {
      await supabase.auth.signOut();
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("error", "unauthorized_admin");
      return NextResponse.redirect(loginUrl);
    }
  }

  if (isTeamRoute) {
    if (!user) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const resolved = await resolveUserRole(supabase, user.email);
    if (resolved.kind === "unauthorized") {
      await supabase.auth.signOut();
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("error", "unauthorized_account");
      return NextResponse.redirect(loginUrl);
    }
  }

  if (pathname === "/login" && user && !searchParams.has("error")) {
    const resolved = await resolveUserRole(supabase, user.email);
    if (resolved.kind === "admin") {
      const adminUrl = request.nextUrl.clone();
      adminUrl.pathname = "/admin";
      adminUrl.search = "";
      return NextResponse.redirect(adminUrl);
    }
    if (resolved.kind === "leader") {
      const teamUrl = request.nextUrl.clone();
      teamUrl.pathname = "/team";
      teamUrl.search = "";
      return NextResponse.redirect(teamUrl);
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
