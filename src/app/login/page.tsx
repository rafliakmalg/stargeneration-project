import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginFormOrganism, type LoginFormState } from "@/components/organisms/LoginFormOrganism";
import { AuthTemplate } from "@/components/templates/AuthTemplate";
import { homeByRole } from "@/lib/navigation";
import { createClient } from "@/lib/supabase/server";
import { isUserRole } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Masuk",
};

export default function LoginPage() {
  async function signIn(_state: LoginFormState, formData: FormData): Promise<LoginFormState> {
    "use server";
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    const supabase = await createClient();
    const {
      data,
      error,
    } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return {
        email,
        error: "Email atau password salah.",
      };
    }

    const role = data.user.app_metadata.role;
    if (!isUserRole(role)) {
      await supabase.auth.signOut();
      return {
        email,
        error: "Akun ini belum punya role. Hubungi admin.",
      };
    }

    redirect(homeByRole[role]);
  }

  return (
    <AuthTemplate>
      <LoginFormOrganism onSubmit={signIn} />
    </AuthTemplate>
  );
}
