"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSectionDefinition } from "@/lib/invitations/sections";

function value(formData: FormData, key: string, max = 500) {
  return String(formData.get(key) ?? "").trim().slice(0, max);
}
function uuid(value: string) { return /^[0-9a-f-]{36}$/i.test(value); }
function path(id?: string, query = "") {
  return id ? `/dashboard/templates/${id}${query ? `?${query}` : ""}` : `/dashboard/templates${query ? `?${query}` : ""}`;
}
function slugify(input: string) {
  return input.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
}
async function draftVersion(id: string) {
  if (!uuid(id)) redirect(path(undefined, "error=invalid"));
  const supabase = await createSupabaseServerClient();
  const { data: template, error } = await supabase.from("templates").select("id").eq("id", id).maybeSingle();
  if (error || !template) redirect(path(undefined, "error=not-found"));
  const { data: version } = await supabase.from("template_versions")
    .select("id, version, design_config, status").eq("template_id", id)
    .eq("status", "draft").order("version", { ascending: false }).limit(1).maybeSingle();
  if (!version) redirect(path(id, "error=no-draft"));
  return { supabase, version };
}

export async function createTemplate(formData: FormData) {
  const admin = await requireAdmin();
  const name = value(formData, "name", 160);
  const slug = slugify(value(formData, "slug", 100) || name);
  const category = value(formData, "category", 30);
  if (!name || !slug || !["universal", "event_specific"].includes(category)) redirect(path(undefined, "error=invalid"));
  const supabase = await createSupabaseServerClient();
  const { data: template, error } = await supabase.from("templates")
    .insert({ name, slug, category, is_active: true }).select("id").single();
  if (error || !template) redirect(path(undefined, error?.code === "23505" ? "error=duplicate" : "error=create"));
  const { data: version, error: versionError } = await supabase.from("template_versions")
    .insert({ template_id: template.id, version: 1, status: "draft", design_config: {} })
    .select("id").single();
  if (versionError || !version) redirect(path(template.id, "error=version-create"));
  await supabase.from("audit_logs").insert({
    admin_user_id: admin.id, action: "template.created", entity_type: "template",
    entity_id: template.id, metadata: { name, slug, category, version: 1 },
  });
  redirect(path(template.id, "created=1"));
}

export async function updateTemplate(formData: FormData) {
  const admin = await requireAdmin();
  const id = value(formData, "template_id", 36);
  const name = value(formData, "name", 160);
  const slug = slugify(value(formData, "slug", 100));
  const category = value(formData, "category", 30);
  const preview = value(formData, "preview_image", 1000);
  const active = value(formData, "is_active", 5) === "true";
  if (!uuid(id) || !name || !slug || !["universal", "event_specific"].includes(category) ||
      (preview && !/^https?:\/\//i.test(preview))) redirect(path(id, "error=invalid"));
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("templates").update({
    name, slug, category, preview_image: preview || null, is_active: active,
  }).eq("id", id);
  if (error) redirect(path(id, error.code === "23505" ? "error=duplicate" : "error=save"));
  await supabase.from("audit_logs").insert({
    admin_user_id: admin.id, action: "template.updated", entity_type: "template",
    entity_id: id, metadata: { name, slug, category, is_active: active },
  });
  redirect(path(id, "saved=1"));
}

export async function createTemplateVersion(formData: FormData) {
  const admin = await requireAdmin();
  const templateId = value(formData, "template_id", 36);
  if (!uuid(templateId)) redirect(path(undefined, "error=invalid"));
  const supabase = await createSupabaseServerClient();
  const { data: template } = await supabase.from("templates").select("id").eq("id", templateId).maybeSingle();
  if (!template) redirect(path(undefined, "error=not-found"));
  const { data: draft } = await supabase.from("template_versions").select("id")
    .eq("template_id", templateId).eq("status", "draft").limit(1).maybeSingle();
  if (draft) redirect(path(templateId, "error=draft-exists"));
  const { data: latest } = await supabase.from("template_versions")
    .select("id, version, design_config").eq("template_id", templateId)
    .order("version", { ascending: false }).limit(1).maybeSingle();
  const nextVersion = (latest?.version ?? 0) + 1;
  const { data: version, error } = await supabase.from("template_versions").insert({
    template_id: templateId, version: nextVersion, status: "draft",
    design_config: latest?.design_config ?? {},
  }).select("id").single();
  if (error || !version) redirect(path(templateId, "error=version-create"));
  if (latest?.id) {
    const { data: sections } = await supabase.from("template_sections")
      .select("section_key, section_type, default_content, default_style, sort_order, is_required")
      .eq("template_version_id", latest.id).order("sort_order");
    if (sections?.length) {
      const { error: copyError } = await supabase.from("template_sections").insert(
        sections.map((section) => ({ ...section, template_version_id: version.id }))
      );
      if (copyError) redirect(path(templateId, "error=version-copy"));
    }
  }
  await supabase.from("audit_logs").insert({
    admin_user_id: admin.id, action: "template.version_created", entity_type: "template",
    entity_id: templateId, metadata: { version: nextVersion },
  });
  redirect(path(templateId, "version-created=1"));
}

export async function saveTemplateDesign(formData: FormData) {
  const admin = await requireAdmin();
  const templateId = value(formData, "template_id", 36);
  const { supabase, version } = await draftVersion(templateId);
  const primary = value(formData, "primary_color", 7);
  const accent = value(formData, "accent_color", 7);
  const background = value(formData, "background_color", 7);
  const textColor = value(formData, "text_color", 7);
  const headingFont = value(formData, "heading_font", 40);
  const bodyFont = value(formData, "body_font", 40);
  const layoutWidth = value(formData, "layout_width", 20);
  const sectionSpacing = value(formData, "section_spacing", 20);
  const motion = value(formData, "motion", 30);
  const colors = [primary, accent, background, textColor];
  const fonts = ["Playfair Display", "Cormorant Garamond", "Lora", "Poppins", "Inter", "Montserrat", "DM Sans"];
  if (!colors.every((item) => /^#[0-9a-f]{6}$/i.test(item)) ||
      !fonts.includes(headingFont) || !fonts.includes(bodyFont) ||
      !["narrow", "standard", "wide"].includes(layoutWidth) ||
      !["compact", "comfortable", "spacious"].includes(sectionSpacing) ||
      !["none", "subtle", "cinematic"].includes(motion)) redirect(path(templateId, "error=design-invalid"));
  const design_config = {
    theme: { primaryColor: primary, accentColor: accent, backgroundColor: background, textColor },
    typography: { headingFont, bodyFont },
    layout: { width: layoutWidth, sectionSpacing },
    motion: { preset: motion },
  };
  const { error } = await supabase.from("template_versions").update({ design_config })
    .eq("id", version.id).eq("status", "draft");
  if (error) redirect(path(templateId, "error=design-save"));
  await supabase.from("audit_logs").insert({
    admin_user_id: admin.id, action: "template.design_updated", entity_type: "template",
    entity_id: templateId, metadata: { version: version.version },
  });
  redirect(path(templateId, "design-saved=1"));
}

export async function addTemplateSection(formData: FormData) {
  const admin = await requireAdmin();
  const templateId = value(formData, "template_id", 36);
  const type = value(formData, "section_type", 80);
  const definition = getSectionDefinition(type);
  if (!definition) redirect(path(templateId, "error=section-type"));
  const { supabase, version } = await draftVersion(templateId);
  const { data: existing, error: loadError } = await supabase.from("template_sections")
    .select("sort_order").eq("template_version_id", version.id)
    .order("sort_order", { ascending: false }).limit(1);
  if (loadError) redirect(path(templateId, "error=section-load"));
  const { error } = await supabase.from("template_sections").insert({
    template_version_id: version.id, section_key: `${type}_${randomUUID().slice(0, 8)}`,
    section_type: type, default_content: definition.defaults, default_style: {},
    sort_order: (existing?.[0]?.sort_order ?? -1) + 1, is_required: false,
  });
  if (error) redirect(path(templateId, "error=section-save"));
  await supabase.from("audit_logs").insert({
    admin_user_id: admin.id, action: "template.section_added", entity_type: "template",
    entity_id: templateId, metadata: { section_type: type },
  });
  redirect(path(templateId, "section-added=1"));
}

export async function updateTemplateSection(formData: FormData) {
  const admin = await requireAdmin();
  const templateId = value(formData, "template_id", 36);
  const sectionId = value(formData, "section_id", 36);
  if (!uuid(sectionId)) redirect(path(templateId, "error=section-invalid"));
  const { supabase, version } = await draftVersion(templateId);
  const { data: section, error: sectionError } = await supabase.from("template_sections")
    .select("section_type").eq("id", sectionId).eq("template_version_id", version.id).maybeSingle();
  const definition = section ? getSectionDefinition(section.section_type) : null;
  if (sectionError || !section || !definition) redirect(path(templateId, "error=section-invalid"));
  const content: Record<string, string> = {};
  for (const field of definition.fields) {
    const item = value(formData, `content_${field.key}`, field.kind === "textarea" ? 4000 : 1000);
    if (field.kind === "url" && item && !/^https?:\/\//i.test(item)) redirect(path(templateId, "error=section-url"));
    content[field.key] = item;
  }
  const required = value(formData, "is_required", 5) === "true";
  const { error } = await supabase.from("template_sections").update({
    default_content: content, is_required: required,
  }).eq("id", sectionId).eq("template_version_id", version.id);
  if (error) redirect(path(templateId, "error=section-save"));
  await supabase.from("audit_logs").insert({
    admin_user_id: admin.id, action: "template.section_updated", entity_type: "template",
    entity_id: templateId, metadata: { section_id: sectionId, section_type: section.section_type },
  });
  redirect(path(templateId, "section-saved=1"));
}

export async function deleteTemplateSection(formData: FormData) {
  const admin = await requireAdmin();
  const templateId = value(formData, "template_id", 36);
  const sectionId = value(formData, "section_id", 36);
  const { supabase, version } = await draftVersion(templateId);
  const { error } = await supabase.from("template_sections").delete()
    .eq("id", sectionId).eq("template_version_id", version.id);
  if (error) redirect(path(templateId, "error=section-delete"));
  await supabase.from("audit_logs").insert({
    admin_user_id: admin.id, action: "template.section_deleted", entity_type: "template",
    entity_id: templateId, metadata: { section_id: sectionId },
  });
  redirect(path(templateId, "section-deleted=1"));
}

export async function publishTemplateVersion(formData: FormData) {
  const admin = await requireAdmin();
  const templateId = value(formData, "template_id", 36);
  const { supabase, version } = await draftVersion(templateId);
  const { count, error: countError } = await supabase.from("template_sections")
    .select("id", { count: "exact", head: true }).eq("template_version_id", version.id);
  if (countError || !count) redirect(path(templateId, "error=empty-version"));
  const { error } = await supabase.from("template_versions").update({
    status: "published", published_at: new Date().toISOString(),
  }).eq("id", version.id).eq("status", "draft");
  if (error) redirect(path(templateId, "error=publish"));
  await supabase.from("audit_logs").insert({
    admin_user_id: admin.id, action: "template.version_published", entity_type: "template",
    entity_id: templateId, metadata: { version: version.version },
  });
  redirect(path(templateId, "published=1"));
}

export async function saveTemplateEventTypes(formData: FormData) {
  const admin = await requireAdmin();
  const templateId = value(formData, "template_id", 36);
  if (!uuid(templateId)) redirect(path(undefined, "error=invalid"));
  const selected = [...new Set(formData.getAll("event_type_ids").map((item) => String(item)).filter(uuid))];
  const supabase = await createSupabaseServerClient();
  const { data: template } = await supabase.from("templates").select("id, category").eq("id", templateId).maybeSingle();
  if (!template) redirect(path(undefined, "error=not-found"));
  if (template.category === "universal" && selected.length) redirect(path(templateId, "error=universal-mapping"));
  if (selected.length) {
    const { data: validEvents, error: eventError } = await supabase.from("event_types")
      .select("id").in("id", selected);
    if (eventError || (validEvents?.length ?? 0) !== selected.length) redirect(path(templateId, "error=mapping-invalid"));
  }
  const { data: existing, error: loadError } = await supabase.from("template_event_types")
    .select("event_type_id").eq("template_id", templateId);
  if (loadError) redirect(path(templateId, "error=mapping-save"));
  const existingIds = (existing ?? []).map((item) => item.event_type_id);
  for (const eventId of selected) {
    const { error } = await supabase.from("template_event_types")
      .upsert({ template_id: templateId, event_type_id: eventId }, { onConflict: "template_id,event_type_id", ignoreDuplicates: true });
    if (error) redirect(path(templateId, "error=mapping-save"));
  }
  for (const eventId of existingIds.filter((id) => !selected.includes(id))) {
    const { error } = await supabase.from("template_event_types").delete()
      .eq("template_id", templateId).eq("event_type_id", eventId);
    if (error) redirect(path(templateId, "error=mapping-save"));
  }
  await supabase.from("audit_logs").insert({
    admin_user_id: admin.id, action: "template.event_types_updated", entity_type: "template",
    entity_id: templateId, metadata: { event_type_ids: selected },
  });
  redirect(path(templateId, "mapping-saved=1"));
}
