"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function clean(value: FormDataEntryValue | null, max: number) {
  return String(value ?? "").trim().slice(0, max);
}

function validId(value: string) {
  return /^[0-9a-f-]{36}$/i.test(value);
}

function slugify(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 90);
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function detailPath(id: string, result: string) {
  return `/dashboard/invitations/${id}?${result}`;
}

async function ensureDraft(id: string) {
  if (!validId(id)) redirect("/dashboard/invitations?error=invalid");
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("invitations")
    .select("id, status").eq("id", id).maybeSingle();

  if (error || !data) redirect("/dashboard/invitations?error=not-found");
  if (data.status !== "draft") redirect(detailPath(id, "error=locked"));
  return supabase;
}

export async function updateInvitationBasics(formData: FormData) {
  const admin = await requireAdmin();
  const id = clean(formData.get("invitation_id"), 36);
  const title = clean(formData.get("title"), 200);
  const slug = slugify(clean(formData.get("slug"), 100));

  if (!validId(id) || !title || !slug) redirect(detailPath(id, "error=invalid"));

  const supabase = await ensureDraft(id);
  const { error } = await supabase.from("invitations")
    .update({ title, slug }).eq("id", id);

  if (error) {
    redirect(detailPath(id, error.code === "23505" ? "error=duplicate" : "error=save"));
  }

  const { error: auditError } = await supabase.from("audit_logs").insert({
    admin_user_id: admin.id,
    action: "invitation.updated",
    entity_type: "invitation",
    entity_id: id,
    metadata: { title, slug },
  });

  redirect(detailPath(id, auditError ? "warning=audit" : "saved=1"));
}

export async function addInvitationPerson(formData: FormData) {
  const admin = await requireAdmin();
  const id = clean(formData.get("invitation_id"), 36);
  const personType = clean(formData.get("person_type"), 60);
  const name = clean(formData.get("name"), 180);
  const label = clean(formData.get("label"), 100);

  if (!validId(id) || !personType || !name) {
    redirect(detailPath(id, "error=person-invalid"));
  }

  const supabase = await ensureDraft(id);
  const { data, error } = await supabase.from("invitation_people").insert({
    invitation_id: id,
    person_type: personType,
    name,
    profile: label ? { label } : {},
    sort_order: 0,
  }).select("id").single();

  if (error || !data) redirect(detailPath(id, "error=person-save"));

  const { error: auditError } = await supabase.from("audit_logs").insert({
    admin_user_id: admin.id,
    action: "invitation.person_added",
    entity_type: "invitation",
    entity_id: id,
    metadata: { person_id: data.id, person_type: personType },
  });

  redirect(detailPath(id, auditError ? "warning=audit" : "person-added=1"));
}

export async function addEventSchedule(formData: FormData) {
  const admin = await requireAdmin();
  const id = clean(formData.get("invitation_id"), 36);
  const title = clean(formData.get("title"), 160);
  const startValue = clean(formData.get("start_at"), 40);
  const endValue = clean(formData.get("end_at"), 40);
  const location = clean(formData.get("location"), 180);
  const address = clean(formData.get("address"), 500);
  const mapUrl = clean(formData.get("map_url"), 1000);
  const notes = clean(formData.get("notes"), 1000);
  const startAt = new Date(startValue);
  const endAt = endValue ? new Date(endValue) : null;

  if (!validId(id) || !title || !startValue || Number.isNaN(startAt.getTime()) ||
      (endAt && (Number.isNaN(endAt.getTime()) || endAt.getTime() < startAt.getTime())) ||
      (mapUrl && !isHttpUrl(mapUrl))) {
    redirect(detailPath(id, "error=schedule-invalid"));
  }

  const supabase = await ensureDraft(id);
  const { data, error } = await supabase.from("event_schedules").insert({
    invitation_id: id,
    title,
    start_at: startAt.toISOString(),
    end_at: endAt?.toISOString() ?? null,
    location: location || null,
    address: address || null,
    map_url: mapUrl || null,
    notes: notes || null,
  }).select("id").single();

  if (error || !data) redirect(detailPath(id, "error=schedule-save"));

  const { error: auditError } = await supabase.from("audit_logs").insert({
    admin_user_id: admin.id,
    action: "invitation.schedule_added",
    entity_type: "invitation",
    entity_id: id,
    metadata: { schedule_id: data.id, title },
  });

  redirect(detailPath(id, auditError ? "warning=audit" : "schedule-added=1"));
}
