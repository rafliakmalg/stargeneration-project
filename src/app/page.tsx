import { redirect } from "next/navigation";

// src/proxy.ts sudah mengarahkan "/" ke dashboard role atau ke /login; ini hanya cadangan.
export default function HomePage() {
  redirect("/login");
}
