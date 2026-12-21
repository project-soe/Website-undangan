"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSectionDefinition } from "@/lib/invitations/sections";

function clean(value: FormDataEntryValue | null, max: number) {
  return String(value ?? "").trim().slice(0, max);
}

function validId(value: string) {
  return /^[0-9a-f-]{36}$/i.test(value);
}

function detailPath(id: string, query: string) {
  return `/dashboard/invitations/${id}?${query}`;
}

async function ensureDraft(id: string) {
  if (!validId(id)) redirect("/dashboard/invitations?error=invalid");
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("invitations")
    .select("id, status, template_version_id").eq("id", id).maybeSingle();
  if (error || !data) redirect("/dashboard/invitations?error=not-found");
  if (data.status !== "draft") redirect(detailPath(id, "error=locked"));
  return { supabase, invitation: data };
}

export async function updateInvitationBasics(formData: FormData) {
  const admin = await requireAdmin();
  const id = clean(formData.get("invitation_id"), 36);
  const title = clean(formData.get("title"), 200);
  const slug = clean(formData.get("slug"), 100).normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 90);
  if (!validId(id) || !title || !slug) redirect(detailPath(id, "error=invalid"));
  const { supabase } = await ensureDraft(id);
  const { error } = await supabase.from("invitations").update({ title, slug }).eq("id", id);
  if (error) redirect(detailPath(id, error.code === "23505" ? "error=duplicate" : "error=save"));
  const { error: auditError } = await supabase.from("audit_logs").insert({
    admin_user_id: admin.id, action: "invitation.updated", entity_type: "invitation",
    entity_id: id, metadata: { title, slug },
  });
  redirect(detailPath(id, auditError ? "warning=audit" : "saved=1"));
}

export async function addInvitationPerson(formData: FormData) {
  const admin = await requireAdmin();
  const id = clean(formData.get("invitation_id"), 36);
  const personType = clean(formData.get("person_type"), 60);
  const name = clean(formData.get("name"), 180);
  const label = clean(formData.get("label"), 100);
  if (!validId(id) || !personType || !name) redirect(detailPath(id, "error=person-invalid"));
  const { supabase } = await ensureDraft(id);
  const { data, error } = await supabase.from("invitation_people").insert({
    invitation_id: id, person_type: personType, name, profile: label ? { label } : {}, sort_order: 0,
  }).select("id").single();
  if (error || !data) redirect(detailPath(id, "error=person-save"));
  const { error: auditError } = await supabase.from("audit_logs").insert({
    admin_user_id: admin.id, action: "invitation.person_added", entity_type: "invitation",
    entity_id: id, metadata: { person_id: data.id, person_type: personType },
  });
  redirect(detailPath(id, auditError ? "warning=audit" : "person-added=1"));
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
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
      (mapUrl && !isHttpUrl(mapUrl))) redirect(detailPath(id, "error=schedule-invalid"));
  const { supabase } = await ensureDraft(id);
  const { data, error } = await supabase.from("event_schedules").insert({
    invitation_id: id, title, start_at: startAt.toISOString(), end_at: endAt?.toISOString() ?? null,
    location: location || null, address: address || null, map_url: mapUrl || null, notes: notes || null,
  }).select("id").single();
  if (error || !data) redirect(detailPath(id, "error=schedule-save"));
  const { error: auditError } = await supabase.from("audit_logs").insert({
    admin_user_id: admin.id, action: "invitation.schedule_added", entity_type: "invitation",
    entity_id: id, metadata: { schedule_id: data.id, title },
  });
  redirect(detailPath(id, auditError ? "warning=audit" : "schedule-added=1"));
}

export async function initializeInvitationSections(formData: FormData) {
  const admin = await requireAdmin();
  const id = clean(formData.get("invitation_id"), 36);
  const { supabase, invitation } = await ensureDraft(id);
  if (!invitation.template_version_id) redirect(detailPath(id, "error=no-template"));
  const [{ data: definitions, error: definitionError }, { data: existing, error: existingError }] = await Promise.all([
    supabase.from("template_sections")
      .select("section_key, section_type, default_content, default_style, sort_order, is_required")
      .eq("template_version_id", invitation.template_version_id).order("sort_order"),
    supabase.from("invitation_sections").select("section_key").eq("invitation_id", id),
  ]);
  if (definitionError || existingError) redirect(detailPath(id, "error=section-load"));
  if (!definitions?.length) redirect(detailPath(id, "error=template-sections-empty"));
  const existingKeys = new Set((existing ?? []).map((item) => item.section_key));
  const rows = definitions.filter((item) => !existingKeys.has(item.section_key) && getSectionDefinition(item.section_type))
    .map((item) => ({
      invitation_id: id, section_key: item.section_key, section_type: item.section_type,
      content: item.default_content ?? {}, style: item.default_style ?? {},
      sort_order: item.sort_order, is_enabled: true,
    }));
  if (!rows.length) redirect(detailPath(id, "error=no-supported-sections"));
  const { error } = await supabase.from("invitation_sections").insert(rows);
  if (error) redirect(detailPath(id, "error=section-save"));
  await supabase.from("audit_logs").insert({
    admin_user_id: admin.id, action: "invitation.sections_initialized", entity_type: "invitation",
    entity_id: id, metadata: { count: rows.length },
  });
  redirect(detailPath(id, "sections-initialized=1"));
}

export async function addInvitationSection(formData: FormData) {
  const admin = await requireAdmin();
  const id = clean(formData.get("invitation_id"), 36);
  const type = clean(formData.get("section_type"), 80);
  const definition = getSectionDefinition(type);
  if (!definition) redirect(detailPath(id, "error=section-type"));
  const { supabase } = await ensureDraft(id);
  const { data: current, error: currentError } = await supabase.from("invitation_sections")
    .select("sort_order").eq("invitation_id", id).order("sort_order", { ascending: false }).limit(1);
  if (currentError) redirect(detailPath(id, "error=section-load"));
  const sortOrder = (current?.[0]?.sort_order ?? -1) + 1;
  const { data, error } = await supabase.from("invitation_sections").insert({
    invitation_id: id, section_key: `${type}_${randomUUID().slice(0, 8)}`,
    section_type: type, content: definition.defaults, style: {}, sort_order: sortOrder, is_enabled: true,
  }).select("id").single();
  if (error || !data) redirect(detailPath(id, "error=section-save"));
  await supabase.from("audit_logs").insert({
    admin_user_id: admin.id, action: "invitation.section_added", entity_type: "invitation",
    entity_id: id, metadata: { section_id: data.id, section_type: type },
  });
  redirect(detailPath(id, "section-added=1"));
}

export async function updateInvitationSection(formData: FormData) {
  const admin = await requireAdmin();
  const id = clean(formData.get("invitation_id"), 36);
  const sectionId = clean(formData.get("section_id"), 36);
  if (!validId(id) || !validId(sectionId)) redirect(detailPath(id, "error=section-invalid"));
  const { supabase } = await ensureDraft(id);
  const { data: section, error: sectionError } = await supabase.from("invitation_sections")
    .select("section_type").eq("id", sectionId).eq("invitation_id", id).maybeSingle();
  const definition = section ? getSectionDefinition(section.section_type) : null;
  if (sectionError || !section || !definition) redirect(detailPath(id, "error=section-invalid"));
  const content: Record<string, string> = {};
  for (const field of definition.fields) {
    content[field.key] = clean(formData.get(`content_${field.key}`), field.kind === "textarea" ? 4000 : 1000);
    if (field.kind === "url" && content[field.key] && !isHttpUrl(content[field.key])) {
      redirect(detailPath(id, "error=section-url"));
    }
  }
  const { error } = await supabase.from("invitation_sections").update({ content })
    .eq("id", sectionId).eq("invitation_id", id);
  if (error) redirect(detailPath(id, "error=section-save"));
  await supabase.from("audit_logs").insert({
    admin_user_id: admin.id, action: "invitation.section_updated", entity_type: "invitation",
    entity_id: id, metadata: { section_id: sectionId, section_type: section.section_type },
  });
  redirect(detailPath(id, "section-saved=1"));
}

export async function toggleInvitationSection(formData: FormData) {
  const admin = await requireAdmin();
  const id = clean(formData.get("invitation_id"), 36);
  const sectionId = clean(formData.get("section_id"), 36);
  const enabled = clean(formData.get("is_enabled"), 5) === "true";
  if (!validId(id) || !validId(sectionId)) redirect(detailPath(id, "error=section-invalid"));
  const { supabase } = await ensureDraft(id);
  const { error } = await supabase.from("invitation_sections").update({ is_enabled: enabled })
    .eq("id", sectionId).eq("invitation_id", id);
  if (error) redirect(detailPath(id, "error=section-save"));
  await supabase.from("audit_logs").insert({
    admin_user_id: admin.id, action: "invitation.section_toggled", entity_type: "invitation",
    entity_id: id, metadata: { section_id: sectionId, is_enabled: enabled },
  });
  redirect(detailPath(id, "section-toggled=1"));
}

export async function moveInvitationSection(formData: FormData) {
  const admin = await requireAdmin();
  const id = clean(formData.get("invitation_id"), 36);
  const sectionId = clean(formData.get("section_id"), 36);
  const direction = clean(formData.get("direction"), 4);
  if (!validId(id) || !validId(sectionId) || !["up", "down"].includes(direction)) {
    redirect(detailPath(id, "error=section-invalid"));
  }
  const { supabase } = await ensureDraft(id);
  const { data: sections, error: loadError } = await supabase.from("invitation_sections")
    .select("id, sort_order").eq("invitation_id", id).order("sort_order").order("created_at");
  if (loadError || !sections) redirect(detailPath(id, "error=section-load"));
  const index = sections.findIndex((item) => item.id === sectionId);
  const otherIndex = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || otherIndex < 0 || otherIndex >= sections.length) redirect(detailPath(id, "sections-moved=1"));
  const current = sections[index];
  const other = sections[otherIndex];
  const first = await supabase.from("invitation_sections").update({ sort_order: other.sort_order })
    .eq("id", current.id).eq("invitation_id", id);
  const second = await supabase.from("invitation_sections").update({ sort_order: current.sort_order })
    .eq("id", other.id).eq("invitation_id", id);
  if (first.error || second.error) redirect(detailPath(id, "error=section-save"));
  await supabase.from("audit_logs").insert({
    admin_user_id: admin.id, action: "invitation.sections_reordered", entity_type: "invitation",
    entity_id: id, metadata: { section_id: sectionId, direction },
  });
  redirect(detailPath(id, "sections-moved=1"));
}
