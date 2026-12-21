import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createTemplate } from "./actions";

export const dynamic = "force-dynamic";

export default async function TemplatesPage({
  searchParams,
}: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const query = await searchParams;
  const supabase = await createSupabaseServerClient();
  const [{ data: templates, error }, { data: versions }] = await Promise.all([
    supabase.from("templates").select("id, name, slug, category, preview_image, is_active, created_at").order("created_at", { ascending: false }),
    supabase.from("template_versions").select("id, template_id, version, status").order("version", { ascending: false }),
  ]);
  const errors: Record<string,string> = {
    invalid: "Lengkapi nama dan kategori template.",
    duplicate: "Slug template sudah digunakan.",
    create: "Template gagal dibuat.",
    "version-create": "Template dibuat, tetapi versi awal gagal dibuat.",
  };
  return <main className="min-h-screen">
    <header className="border-b border-stone-200 bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
      <div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Website Undangan</p><p className="mt-1 font-semibold">Manajemen template</p></div>
      <Link href="/dashboard" className="rounded-lg border border-stone-300 px-4 py-2 text-sm">← Dashboard</Link>
    </div></header>
    <div className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Template undangan</h1>
      <p className="mt-2 text-sm text-muted">Kelola katalog, versi desain, susunan section, dan publikasi template.</p>
      {query.error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{errors[String(query.error)] ?? "Terjadi kesalahan."}</p>}
      {query.created && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">Template dan versi draft pertama berhasil dibuat.</p>}
      <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-6">
        <h2 className="text-lg font-semibold">Buat template baru</h2>
        <form action={createTemplate} className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">Nama template
            <input name="name" required maxLength={160} placeholder="Contoh: The Red Moon" className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3" />
          </label>
          <label className="text-sm font-medium">Slug (opsional)
            <input name="slug" maxLength={100} placeholder="the-red-moon" className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3" />
          </label>
          <label className="text-sm font-medium sm:col-span-2">Kategori
            <select name="category" defaultValue="universal" className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-3 py-3">
              <option value="universal">Universal — dapat dipakai berbagai acara</option>
              <option value="event_specific">Khusus jenis acara</option>
            </select>
          </label>
          <div className="sm:col-span-2"><button className="rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white">+ Buat template</button></div>
        </form>
      </section>
      <section className="mt-8">
        <div className="flex items-center justify-between"><h2 className="text-xl font-semibold">Katalog template</h2><span className="text-sm text-muted">{templates?.length ?? 0} template</span></div>
        {!templates?.length ? <p className="mt-4 rounded-2xl border border-dashed border-stone-300 p-8 text-center text-sm text-muted">Belum ada template. Buat template pertama untuk mulai menyusun desain.</p> : <div className="mt-4 grid gap-4 md:grid-cols-2">
          {templates.map((template) => {
            const templateVersions = (versions ?? []).filter((version) => version.template_id === template.id);
            const published = templateVersions.find((version) => version.status === "published");
            const draft = templateVersions.find((version) => version.status === "draft");
            return <article key={template.id} className="rounded-2xl border border-stone-200 bg-white p-6">
              <div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold">{template.name}</h3><p className="mt-1 text-xs text-muted">/{template.slug} · {template.category === "universal" ? "Universal" : "Khusus acara"}</p></div>
                <span className={template.is_active ? "rounded-full bg-emerald-50 px-2.5 py-1 text-xs text-emerald-700" : "rounded-full bg-stone-100 px-2.5 py-1 text-xs text-stone-600"}>{template.is_active ? "Aktif" : "Nonaktif"}</span></div>
              <p className="mt-4 text-sm text-muted">{published ? `Versi terbit: v${published.version}` : "Belum ada versi terbit"}{draft ? ` · Draft: v${draft.version}` : ""}</p>
              <Link href={`/dashboard/templates/${template.id}`} className="mt-5 inline-flex rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold hover:bg-stone-50">Kelola template →</Link>
            </article>;
          })}
        </div>}
      </section>
    </div>
  </main>;
}
