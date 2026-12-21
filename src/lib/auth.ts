import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AdminProfile = {
  id: string;
  name: string;
  role: "super_admin" | "admin" | "editor";
  is_active: boolean;
};

export async function getActiveAdmin() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user) return null;

  const { data: admin, error } = await supabase
    .from("admin_users")
    .select("id, name, role, is_active")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (error || !admin || !admin.is_active) return null;
  return admin as AdminProfile;
}

export async function requireAdmin() {
  const admin = await getActiveAdmin();
  if (!admin) redirect("/login");
  return admin;
}
