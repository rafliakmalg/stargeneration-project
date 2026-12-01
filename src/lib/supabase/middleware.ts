import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { homeByRole } from "@/lib/navigation";
import { isUserRole } from "@/lib/utils";
import type { Database } from "@/types/database";

// Memperbarui sesi login di setiap request, lalu mengarahkan user ke area role-nya.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({
            name,
            value,
          }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({
            name,
            options,
            value,
          }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Jangan taruh kode di antara createServerClient dan getClaims(): di sinilah sesi diperbarui.
  const { data } = await supabase.auth.getClaims();

  // Role diambil dari token (app_metadata) agar tidak perlu query database di setiap request.
  // Ini hanya pengarah halaman; akses data tetap dijaga RLS.
  const role = data?.claims.app_metadata?.role;
  const pathname = request.nextUrl.pathname;

  function redirectTo(path: string) {
    const redirectResponse = NextResponse.redirect(new URL(path, request.url));
    // Cookie sesi yang baru diperbarui harus ikut, kalau tidak user ter-logout.
    response.cookies.getAll().forEach((cookie) => redirectResponse.cookies.set(cookie));
    return redirectResponse;
  }

  if (!isUserRole(role)) {
    return pathname === "/login" ? response : redirectTo("/login");
  }

  if (pathname === "/" || pathname === "/login") {
    return redirectTo(homeByRole[role]);
  }

  const area = pathname.split("/")[1];
  if (isUserRole(area) && area !== role) {
    return redirectTo(homeByRole[role]);
  }

  return response;
}
