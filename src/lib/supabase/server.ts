import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import type { Database } from "@/types/database";

// Supabase client untuk kode di server (halaman, Server Actions). Membaca cookie login.
export async function createClient() {
  // Data user selalu dibaca saat request. Tanpa ini Next mencoba prerender
  // dan gagal karena Supabase membaca jam sekarang untuk cek token kedaluwarsa.
  await connection();
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({
              name,
              options,
              value,
            }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Dipanggil dari Server Component: cookie hanya bisa dibaca di sana.
            // Sesi sudah diperbarui oleh src/proxy.ts, jadi aman diabaikan.
          }
        },
      },
    },
  );
}
