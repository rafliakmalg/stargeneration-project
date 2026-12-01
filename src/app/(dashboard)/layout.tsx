import { redirect } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import { SidebarOrganism } from "@/components/organisms/SidebarOrganism";
import { DashboardTemplate } from "@/components/templates/DashboardTemplate";
import { navigationByRole, roleLabels } from "@/lib/navigation";
import { createClient } from "@/lib/supabase/server";

export default function DashboardLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  async function signOut() {
    "use server";
    const supabase = await createClient();
    await supabase.auth.signOut();
    redirect("/login");
  }

  const sidebar = (
    <Suspense fallback={<div className="h-16 md:h-full" />}>
      <DashboardSidebar onSignOut={signOut} />
    </Suspense>
  );

  return <DashboardTemplate sidebar={sidebar}>{children}</DashboardTemplate>;
}

// Membaca sesi, jadi dipisah ke dalam Suspense agar isi halaman tidak ikut menunggu.
async function DashboardSidebar({ onSignOut }: { onSignOut: () => Promise<void> }) {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;
  if (!userId) {
    redirect("/login");
  }

  const { data: user } = await supabase
    .from("users")
    .select("name, role")
    .eq("id", userId)
    .single();
  if (!user) {
    redirect("/login");
  }

  return (
    <SidebarOrganism
      items={navigationByRole[user.role]}
      onSignOut={onSignOut}
      roleLabel={roleLabels[user.role]}
      userName={user.name}
    />
  );
}
