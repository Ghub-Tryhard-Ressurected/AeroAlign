import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const ROLE_COOKIE = "aeroalign-role";
const UID_COOKIE  = "aeroalign-uid";   // tracks which user owns the cached role
const VALID_ROLES = ["Employee", "Manager", "Admin"] as const;
type Role = (typeof VALID_ROLES)[number];

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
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
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // ── Public routes ────────────────────────────────────────────
  const publicRoutes = ["/login", "/auth/callback"];
  if (publicRoutes.some((r) => pathname.startsWith(r))) {
    if (user && pathname === "/login") {
      const role = await resolveRole(supabase, request, supabaseResponse, user.id);
      return NextResponse.redirect(new URL(roleToDashboard(role), request.url));
    }
    return supabaseResponse;
  }

  // ── Not logged in ─────────────────────────────────────────────
  if (!user) {
    // Clear stale role cookie on logout
    const res = NextResponse.redirect(new URL("/login", request.url));
    res.cookies.set(ROLE_COOKIE, "", { maxAge: 0, path: "/" });
    return res;
  }

  // ── Resolve role (cache-first) ────────────────────────────────
  const role = await resolveRole(supabase, request, supabaseResponse, user.id);
  const dashboard = roleToDashboard(role);

  // ── Redirect root to role dashboard ──────────────────────────
  if (pathname === "/") {
    return NextResponse.redirect(new URL(dashboard, request.url));
  }

  // ── Route guard (prevent cross-role access) ───────────────────
  if (pathname.startsWith("/employee") && role !== "Employee") {
    return NextResponse.redirect(new URL(dashboard, request.url));
  }
  if (pathname.startsWith("/manager") && role !== "Manager") {
    return NextResponse.redirect(new URL(dashboard, request.url));
  }
  if (pathname.startsWith("/admin") && role !== "Admin") {
    return NextResponse.redirect(new URL(dashboard, request.url));
  }

  return supabaseResponse;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

async function resolveRole(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  request: NextRequest,
  response: NextResponse,
  userId: string
): Promise<Role> {
  // Cache hit only when BOTH the UID and role cookies are present and UID matches
  const cachedUid  = request.cookies.get(UID_COOKIE)?.value;
  const cachedRole = request.cookies.get(ROLE_COOKIE)?.value;

  if (
    cachedUid === userId &&
    cachedRole &&
    (VALID_ROLES as readonly string[]).includes(cachedRole)
  ) {
    return cachedRole as Role;
  }

  // Cache miss or user switch — call the SECURITY DEFINER RPC (bypasses RLS)
  const { data: roleText } = await supabase.rpc("get_my_role");

  const role: Role = (VALID_ROLES as readonly string[]).includes(roleText)
    ? (roleText as Role)
    : "Employee";

  // Write both cookies (1 hour)
  const cookieOpts = { maxAge: 3600, path: "/", sameSite: "lax" as const };
  response.cookies.set(ROLE_COOKIE, role,   cookieOpts);
  response.cookies.set(UID_COOKIE,  userId, cookieOpts);

  return role;
}

function roleToDashboard(role: Role): string {
  switch (role) {
    case "Manager":
      return "/manager";
    case "Admin":
      return "/admin";
    default:
      return "/employee";
  }
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
