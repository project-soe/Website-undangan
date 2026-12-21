"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function clean(value: FormDataEntryValue | null, max: number) {
  return String(value ?? "").trim().slice(0, max);
}

export async function createCustomer(formData: FormData) {
  const admin = await requireAdmin();
  const name = clean(formData.get("name"), 160);
  const phone = clean(formData.get("phone"), 40) || null;
  const rawEmail = clean(formData.get("email"), 254);
  const email = rawEmail ? rawEmail.toLowerCase() : null;
  const address = clean(formData.get("address"), 500) || null;
  const notes = clean(formData.get("notes"), 2000) || null;

  if (!name) redirect("/dashboard/customers?error=name");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    redirect("/dashboard/customers?error=email");
  }

  const supabase = await createSupabaseServerClient();
  const { data: customer, error } = await supabase
    .from("customers")
    .insert({ name, phone, email, address, notes })
    .select("id")
    .single();

  if (error || !customer) {
    redirect("/dashboard/customers?error=save");
  }

  const { error: auditError } = await supabase.from("audit_logs").insert({
    admin_user_id: admin.id,
    action: "customer.created",
    entity_type: "customer",
    entity_id: customer.id,
    metadata: { name },
  });

  if (auditError) {
    redirect("/dashboard/customers?warning=audit");
  }

  redirect("/dashboard/customers?created=1");
}
