import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SECTION_DEFINITIONS, getSectionDefinition } from "@/lib/invitations/sections";
import {
  updateTemplate, createTemplateVersion, saveTemplateDesign, addTemplateSection,
  updateTemplateSection, deleteTemplateSection, publishTemplateVersion, saveTemplateEventTypes,
} from "../actions";

export const dynamic = "force-dynamic";

const messages: Record<string,string> = {
  invalid: "Periksa kembali data template.", duplicate: "Slug sudah digunakan template lain.",
  save: "Perubahan template gagal disimpan.", "version-create": "Versi draft gagal dibuat.",
  "version-copy": "Versi dibuat tetapi penyalinan section gagal. Periksa versi tersebut sebelum melanjutkan.",
  "draft-exists": "Masih ada versi draft. Selesaikan atau terbitkan terlebih dahulu.",
  "no-draft": "Belum ada versi draft. Buat versi baru untuk mulai mengedit.",
  "design-invalid": "Periksa warna, font, layout, dan preset animasi.",
  "design-save": "Pengaturan desain gagal disimpan.", "section-type": "Tipe section tidak dikenal.",
  "section-load": "Section gagal dimuat.", "section-save": "Section gagal disimpan.",
  "section-invalid": "Section tidak ditemukan.", "section-url": "URL gambar harus menggunakan HTTP atau HTTPS.",
  "section-delete": "Section gagal dihapus.", "empty-version": "Tambahkan minimal satu section sebelum menerbitkan.",
  publish: "Versi template gagal diterbitkan.", "not-found": "Template tidak ditemukan.",
  "universal-mapping": "Template universal tidak perlu dipetakan ke jenis acara.",
  "mapping-invalid": "Salah satu jenis acara tidak valid.", "mapping-save": "Kesesuaian jenis acara gagal disimpan.",
};

function readContent(content: unknown, key: string, fallback = "") {
  if (typeof content !== "object" || content === null || !(key in content)) return fallback;
  const value = (content as Record<string,unknown>)[key];
  return typeof value === "string" ? value : fallback;
}
function readConfig(config: unknown, path: string[], fallback: string) {
  let current: unknown = config;
  for (const key of path) {
    if (typeof current !== "object" || current === null || !(key in current)) return fallback;
    current = (current as Record<string,unknown>)[key];
  }
  return typeof current === "string" ? current : fallback;
}

export default async function TemplateDetailPage({
  params, searchParams,
}: { params: Promise<{id:string}>; searchParams: Promise<Record<string,string|string[]|undefined>> }) {
  await requireAdmin();
  const { id } = await params;
  const query = await searchParams;
  const supabase = await createSupabaseServerClient();
  const [{data: template,error}, {data: versions}, {data: events}] = await Promise.all([
    supabase.from("templates").select("id,name,slug,category,preview_image,is_active,created_at").eq("id",id).maybeSingle(),
    supabase.from("template_versions").select("id,version,status,design_config,published_at,created_at").eq("template_id",id).order("version",{ascending:false}),
    supabase.from("event_types").select("id,name,slug,is_active").order("name"),
  ]);
  if (error || !template) notFound();
  const draft = versions?.find((item) => item.status === "draft") ?? null;
  const selectedVersion = draft ?? versions?.[0] ?? null;
  const [{data: sections}, {data: mappings}] = await Promise.all([
    selectedVersion ? supabase.from("template_sections").select("id,section_key,section_type,default_content,default_style,sort_order,is_required").eq("template_version_id",selectedVersion.id).order("sort_order") : Promise.resolve({data:[],error:null}),
    supabase.from("template_event_types").select("event_type_id").eq("template_id",id),
  ]);
  const config = selectedVersion?.design_config ?? {};
  const eventIds = new Set((mappings ?? []).map((item) => item.event_type_id));
  const success = ["saved","version-created","design-saved","section-added","section-saved","section-deleted","published","mapping-saved"].some((key) => query[key] === "1");
  return <main className="min-h-screen">
    <header className="border-b border-stone-200 bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
      <div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Website Undangan</p><p className="mt-1 font-semibold">Detail template</p></div>
      <Link href="/dashboard/templates" className="rounded-lg border border-stone-300 px-4 py-2 text-sm">← Katalog template</Link>
    </div></header>
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-sm text-muted">Katalog template · {template.category === "universal" ? "Universal" : "Khusus acara"}</p><h1 className="mt-2 text-3xl font-semibold">{template.name}</h1><p className="mt-2 text-sm text-muted">/{template.slug}</p></div>
        <span className={template.is_active ? "rounded-full bg-emerald-50 px-3 py-1 text-xs text-emerald-700" : "rounded-full bg-stone-100 px-3 py-1 text-xs text-stone-600"}>{template.is_active ? "Aktif" : "Nonaktif"}</span></div>
      {success && <p role="status" className="mt-6 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">Perubahan berhasil disimpan.</p>}
      {query.error && <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">{messages[String(query.error)] ?? "Terjadi kesalahan."}</p>}
      <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-6">
        <h2 className="text-lg font-semibold">Informasi template</h2>
        <form action={updateTemplate} className="mt-5 grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="template_id" value={id}/>
          <label className="text-sm font-medium">Nama<input name="name" required maxLength={160} defaultValue={template.name} className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3"/></label>
          <label className="text-sm font-medium">Slug<input name="slug" required maxLength={100} defaultValue={template.slug} className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3"/></label>
          <label className="text-sm font-medium">Kategori<select name="category" defaultValue={template.category} className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-3 py-3"><option value="universal">Universal</option><option value="event_specific">Khusus acara</option></select></label>
          <label className="text-sm font-medium">URL gambar preview<input name="preview_image" type="url" defaultValue={template.preview_image ?? ""} className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3"/></label>
          <label className="text-sm font-medium">Status<select name="is_active" defaultValue={String(template.is_active)} className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-3 py-3"><option value="true">Aktif</option><option value="false">Nonaktif</option></select></label>
          <div className="sm:col-span-2"><button className="rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white">Simpan informasi</button></div>
        </form>
      </section>
      <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-lg font-semibold">Versi template</h2><p className="mt-1 text-sm text-muted">Versi yang sudah terbit tidak diubah. Perubahan selanjutnya dibuat sebagai versi baru.</p></div>
          {!draft && <form action={createTemplateVersion}><input type="hidden" name="template_id" value={id}/><button className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold">+ Buat versi baru</button></form>}</div>
        <div className="mt-4 flex flex-wrap gap-2">{versions?.map((version) => <span key={version.id} className="rounded-full bg-stone-100 px-3 py-1.5 text-xs">v{version.version} · {version.status}</span>)}</div>
        {selectedVersion && <p className="mt-4 text-sm text-muted">Editor menampilkan {draft ? "versi draft aktif" : "versi terbaru yang sudah diterbitkan (read-only)"}: v{selectedVersion.version}.</p>}
      </section>
      {selectedVersion && <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-6">
        <div><h2 className="text-lg font-semibold">Sistem desain</h2><p className="mt-1 text-sm text-muted">Warna, tipografi, lebar layout, jarak section, dan preset gerakan disimpan pada design_config versi ini.</p></div>
        {draft ? <form action={saveTemplateDesign} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <input type="hidden" name="template_id" value={id}/>
          <label className="text-sm font-medium">Warna utama<input name="primary_color" type="color" defaultValue={readConfig(config,["theme","primaryColor"],"#392d35")} className="mt-2 h-12 w-full rounded-lg border border-stone-300 p-1"/></label>
          <label className="text-sm font-medium">Warna aksen<input name="accent_color" type="color" defaultValue={readConfig(config,["theme","accentColor"],"#b58b68")} className="mt-2 h-12 w-full rounded-lg border border-stone-300 p-1"/></label>
          <label className="text-sm font-medium">Latar<input name="background_color" type="color" defaultValue={readConfig(config,["theme","backgroundColor"],"#faf7f2")} className="mt-2 h-12 w-full rounded-lg border border-stone-300 p-1"/></label>
          <label className="text-sm font-medium">Warna teks<input name="text_color" type="color" defaultValue={readConfig(config,["theme","textColor"],"#282326")} className="mt-2 h-12 w-full rounded-lg border border-stone-300 p-1"/></label>
          <label className="text-sm font-medium">Font judul<select name="heading_font" defaultValue={readConfig(config,["typography","headingFont"],"Playfair Display")} className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-3 py-3">{["Playfair Display","Cormorant Garamond","Lora","Poppins","Inter","Montserrat","DM Sans"].map((font)=><option key={font}>{font}</option>)}</select></label>
          <label className="text-sm font-medium">Font isi<select name="body_font" defaultValue={readConfig(config,["typography","bodyFont"],"DM Sans")} className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-3 py-3">{["Playfair Display","Cormorant Garamond","Lora","Poppins","Inter","Montserrat","DM Sans"].map((font)=><option key={font}>{font}</option>)}</select></label>
          <label className="text-sm font-medium">Lebar layout<select name="layout_width" defaultValue={readConfig(config,["layout","width"],"standard")} className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-3 py-3"><option value="narrow">Sempit</option><option value="standard">Standar</option><option value="wide">Lebar</option></select></label>
          <label className="text-sm font-medium">Jarak antar bagian<select name="section_spacing" defaultValue={readConfig(config,["layout","sectionSpacing"],"comfortable")} className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-3 py-3"><option value="compact">Rapat</option><option value="comfortable">Nyaman</option><option value="spacious">Lapang</option></select></label>
          <label className="text-sm font-medium sm:col-span-2">Preset animasi<select name="motion" defaultValue={readConfig(config,["motion","preset"],"subtle")} className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-3 py-3"><option value="none">Tanpa animasi</option><option value="subtle">Halus</option><option value="cinematic">Cinematic</option></select></label>
          <div className="sm:col-span-2 lg:col-span-4"><button className="rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white">Simpan sistem desain</button></div>
        </form> : <pre className="mt-4 overflow-x-auto rounded-xl bg-stone-50 p-4 text-xs">{JSON.stringify(config,null,2)}</pre>}
      </section>}
      {selectedVersion && <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-6">
        <h2 className="text-lg font-semibold">Susunan section template</h2><p className="mt-1 text-sm text-muted">Section ini menjadi struktur awal saat template dipilih pada pembuatan undangan.</p>
        {!sections?.length && <p className="mt-4 rounded-xl bg-stone-50 p-4 text-sm text-muted">Belum ada section.</p>}
        <div className="mt-4 space-y-4">{sections?.map((section,index)=>{
          const definition=getSectionDefinition(section.section_type);
          return <article key={section.id} className="rounded-xl border border-stone-200 p-5">
            <div className="flex items-center justify-between gap-3"><div><p className="font-semibold">{definition?.label ?? section.section_type}</p><p className="mt-1 text-xs text-muted">{section.section_key} · Urutan {index+1}</p></div>{draft && <form action={deleteTemplateSection}><input type="hidden" name="template_id" value={id}/><input type="hidden" name="section_id" value={section.id}/><button className="rounded-lg border border-red-200 px-3 py-1.5 text-xs text-red-700">Hapus</button></form>}</div>
            {definition && draft && <form action={updateTemplateSection} className="mt-4 grid gap-4 sm:grid-cols-2"><input type="hidden" name="template_id" value={id}/><input type="hidden" name="section_id" value={section.id}/>
              {definition.fields.map((field)=><label key={field.key} className={field.kind==="textarea"?"text-sm font-medium sm:col-span-2":"text-sm font-medium"}>{field.label}
                {field.kind==="textarea"?<textarea name={`content_${field.key}`} rows={3} maxLength={4000} defaultValue={readContent(section.default_content,field.key,definition.defaults[field.key]??"")} className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3"/>:<input name={`content_${field.key}`} type={field.kind==="url"?"url":"text"} maxLength={1000} defaultValue={readContent(section.default_content,field.key,definition.defaults[field.key]??"")} className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3"/>}</label>)}
              <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="is_required" value="true" defaultChecked={section.is_required}/> Wajib ada pada undangan</label>
              <div className="sm:col-span-2"><button className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold">Simpan section</button></div>
            </form>}
            {!definition && <p className="mt-3 text-sm text-amber-700">Tipe section belum didukung editor form.</p>}
          </article>;
        })}</div>
        {draft && <form action={addTemplateSection} className="mt-5 flex flex-col gap-3 border-t border-stone-100 pt-5 sm:flex-row"><input type="hidden" name="template_id" value={id}/><select name="section_type" defaultValue="hero" className="flex-1 rounded-xl border border-stone-300 bg-white px-3 py-3">{SECTION_DEFINITIONS.map((item)=><option key={item.type} value={item.type}>{item.label}</option>)}</select><button className="rounded-xl border border-stone-300 px-5 py-3 text-sm font-semibold">+ Tambah section</button></form>}
        {draft && <form action={publishTemplateVersion} className="mt-6 border-t border-stone-100 pt-5"><input type="hidden" name="template_id" value={id}/><button className="rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white">Terbitkan versi v{selectedVersion.version}</button><p className="mt-2 text-xs text-muted">Setelah diterbitkan, versi ini tidak dapat diedit. Buat versi baru untuk perubahan berikutnya.</p></form>}
      </section>}
    </div>
  </main>;
}
