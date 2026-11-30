import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

/**
 * Verifies the current user is authenticated and has an admin profile.
 * Redirects to /admin/login if not authorized.
 */
export async function requireAdmin(): Promise<{
  userId: string;
  email: string | undefined;
  profile: Profile;
}> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .eq("role", "admin")
    .maybeSingle();

  if (error || !profile) {
    redirect("/admin/login?error=unauthorized");
  }

  return {
    userId: user.id,
    email: user.email,
    profile: profile as Profile,
  };
}
