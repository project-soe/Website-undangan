"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function clean(value: FormDataEntryValue | null, max: number) {
  return String(value ?? "").trim().slice(0, max);
}

function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 100);
}

export async function createEventType(formData: FormData) {
  const admin = await requireAdmin();
  if (admin.role === "editor") redirect("/dashboard/event-types?error=forbidden");

  const name = clean(formData.get("name"), 100);
  const description = clean(formData.get("description"), 500) || null;
  const slug = slugify(name);

  if (!name || !slug) redirect("/dashboard/event-types?error=invalid");

  const supabase = await createSupabaseServerClient();
  const { data: eventType, error } = await supabase
    .from("event_types")
    .insert({ name, slug, description, is_active: true })
    .select("id")
    .single();

  if (error || !eventType) {
    redirect(`/dashboard/event-types?error=${error?.code === "23505" ? "duplicate" : "save"}`);
  }

  const { error: auditError } = await supabase.from("audit_logs").insert({
    admin_user_id: admin.id,
    action: "event_type.created",
    entity_type: "event_type",
    entity_id: eventType.id,
    metadata: { name, slug },
  });

  redirect(auditError ? "/dashboard/event-types?warning=audit" : "/dashboard/event-types?created=1");
}

export async function setEventTypeActive(formData: FormData) {
  const admin = await requireAdmin();
  if (admin.role === "editor") redirect("/dashboard/event-types?error=forbidden");

  const id = clean(formData.get("id"), 64);
  const activeValue = clean(formData.get("active"), 5);
  if (!/^[0-9a-f-]{36}$/i.test(id) || !["true", "false"].includes(activeValue)) {
    redirect("/dashboard/event-types?error=invalid");
  }

  const is_active = activeValue === "true";
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("event_types").update({ is_active }).eq("id", id);
  if (error) redirect("/dashboard/event-types?error=save");

  const { error: auditError } = await supabase.from("audit_logs").insert({
    admin_user_id: admin.id,
    action: is_active ? "event_type.activated" : "event_type.deactivated",
    entity_type: "event_type",
    entity_id: id,
    metadata: {},
  });

  redirect(auditError ? "/dashboard/event-types?warning=audit" : "/dashboard/event-types?updated=1");
}
