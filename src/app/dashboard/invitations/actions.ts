"use server";

import { randomUUID } from "node:crypto";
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
    .slice(0, 90);
}

const basePath = "/dashboard/invitations/new";

export async function createInvitation(formData: FormData) {
  const admin = await requireAdmin();
  const customerId = clean(formData.get("customer_id"), 36);
  const eventTypeId = clean(formData.get("event_type_id"), 36);
  const templateVersionId = clean(formData.get("template_version_id"), 36) || null;
  const title = clean(formData.get("title"), 200);
  const requestedSlug = clean(formData.get("slug"), 100);

  if (!/^[0-9a-f-]{36}$/i.test(customerId) || !/^[0-9a-f-]{36}$/i.test(eventTypeId) || !title) {
    redirect(`${basePath}?error=invalid`);
  }

  const baseSlug = slugify(requestedSlug || title);
  if (!baseSlug) redirect(`${basePath}?error=invalid`);
  const slug = requestedSlug ? baseSlug : `${baseSlug}-${randomUUID().slice(0, 6)}`;

  const supabase = await createSupabaseServerClient();

  const [customerResult, eventResult] = await Promise.all([
    supabase.from("customers").select("id").eq("id", customerId).maybeSingle(),
    supabase.from("event_types").select("id").eq("id", eventTypeId).eq("is_active", true).maybeSingle(),
  ]);

  if (customerResult.error || !customerResult.data) redirect(`${basePath}?error=customer`);
  if (eventResult.error || !eventResult.data) redirect(`${basePath}?error=event`);

  if (templateVersionId) {
    if (!/^[0-9a-f-]{36}$/i.test(templateVersionId)) redirect(`${basePath}?error=template`);

    const { data: version, error: versionError } = await supabase
      .from("template_versions")
      .select("id, template_id")
      .eq("id", templateVersionId)
      .eq("status", "published")
      .maybeSingle();

    if (versionError || !version) redirect(`${basePath}?error=template`);

    const [{ data: template, error: templateError }, { data: eventMapping, error: mappingError }] = await Promise.all([
      supabase.from("templates").select("id, category").eq("id", version.template_id).eq("is_active", true).maybeSingle(),
      supabase.from("template_event_types").select("template_id").eq("template_id", version.template_id).eq("event_type_id", eventTypeId).maybeSingle(),
    ]);

    if (templateError || !template || mappingError) redirect(`${basePath}?error=template`);
    if (template.category !== "universal" && !eventMapping) redirect(`${basePath}?error=compatibility`);
  }

  const { data: invitation, error } = await supabase
    .from("invitations")
    .insert({
      customer_id: customerId,
      event_type_id: eventTypeId,
      template_version_id: templateVersionId,
      title,
      slug,
      status: "draft",
      created_by: admin.id,
    })
    .select("id")
    .single();

  if (error || !invitation) {
    redirect(`${basePath}?error=${error?.code === "23505" ? "duplicate" : "save"}`);
  }

  const { error: auditError } = await supabase.from("audit_logs").insert({
    admin_user_id: admin.id,
    action: "invitation.created",
    entity_type: "invitation",
    entity_id: invitation.id,
    metadata: { title, slug, status: "draft" },
  });

  redirect(auditError
    ? `/dashboard/invitations?warning=audit`
    : `/dashboard/invitations/${invitation.id}?created=1`);
}
