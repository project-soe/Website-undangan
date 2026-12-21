import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SECTION_DEFINITIONS, getSectionDefinition } from "@/lib/invitations/sections";
import {
  addEventSchedule, addInvitationPerson, updateInvitationBasics,
  addInvitationSection, initializeInvitationSections, updateInvitationSection,
  toggleInvitationSection, moveInvitationSection,
} from "./actions";

export const dynamic = "force-dynamic";

const messages: Record<string, string> = {
  locked: "Undangan yang sudah diterbitkan atau diarsipkan tidak dapat diubah melalui editor draft.",
  invalid: "Periksa kembali judul dan slug undangan.",
  duplicate: "Slug tersebut sudah digunakan undangan lain.",
  save: "Perubahan undangan gagal disimpan.",
  "person-invalid": "Jenis dan nama orang wajib diisi.",
  "person-save": "Data orang gagal disimpan.",
  "schedule-invalid": "Periksa judul, tanggal, waktu, dan URL peta.",
  "schedule-save": "Jadwal acara gagal disimpan.",
  "no-template": "Pilih template terlebih dahulu untuk memuat susunan section bawaan.",
  "section-load": "Data section gagal dimuat.",
  "template-sections-empty": "Template ini belum memiliki definisi section. Tambahkan section secara manual.",
  "no-supported-sections": "Tidak ada section template yang cocok dengan editor saat ini.",
  "section-type": "Jenis section tidak dikenali.",
  "section-invalid": "Section tidak ditemukan atau tidak didukung.",
  "section-url": "URL gambar harus menggunakan alamat HTTP atau HTTPS yang valid.",
  "section-save": "Section gagal disimpan.",
};

function dateLabel(value: string) {
  return new Date(value).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" });
}

function contentValue(content: unknown, key: string, fallback = "") {
  if (typeof content !== "object" || content === null || !(key in content)) return fallback;
  const value = (content as Record<string, unknown>)[key];
  return typeof value === "string" ? value : fallback;
}

export default async function InvitationDetailPage({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const { id } = await params;
  const query = await searchParams;
  const supabase = await createSupabaseServerClient();

  const { data: invitation, error } = await supabase.from("invitations")
    .select("id, title, slug, status, theme_config, template_version_id, created_at, customers(name), event_types(name)")
    .eq("id", id).maybeSingle();
  if (error || !invitation) notFound();

  const [{ data: people }, { data: schedules }, { data: sections }, { data: templateSections }] = await Promise.all([
    supabase.from("invitation_people").select("id, person_type, name, profile, sort_order")
      .eq("invitation_id", id).order("sort_order").order("created_at"),
    supabase.from("event_schedules").select("id, title, start_at, end_at, location, address, map_url, notes")
      .eq("invitation_id", id).order("start_at"),
    supabase.from("invitation_sections")
      .select("id, section_key, section_type, content, style, sort_order, is_enabled")
      .eq("invitation_id", id).order("sort_order").order("created_at"),
    invitation.template_version_id
      ? supabase.from("template_sections").select("id").eq("template_version_id", invitation.template_version_id)
      : Promise.resolve({ data: [], error: null }),
  ]);
  const customer = Array.isArray(invitation.customers) ? invitation.customers[0] : invitation.customers;
  const eventType = Array.isArray(invitation.event_types) ? invitation.event_types[0] : invitation.event_types;
  const isDraft = invitation.status === "draft";
  const errorKey = typeof query.error === "string" ? query.error : "";
  const success = ["saved", "person-added", "schedule-added", "sections-initialized", "section-added", "section-saved", "section-toggled", "sections-moved"].some((key) => query[key] === "1");

  return (
    <main className="min-h-screen">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Website Undangan</p><p className="mt-1 font-semibold">Editor undangan</p></div>
          <Link href="/dashboard/invitations" className="rounded-lg border border-stone-300 px-4 py-2 text-sm hover:bg-stone-50">← Daftar undangan</Link>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-muted">{customer?.name ?? "Pelanggan"} · {eventType?.name ?? "Acara"}</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">{invitation.title}</h1>
            <p className="mt-2 text-sm text-muted">/{invitation.slug} · Status: {invitation.status}</p>
          </div>
          <span className={isDraft ? "rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800" : "rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-700"}>
            {isDraft ? "Draft dapat diedit" : "Terkunci"}
          </span>
        </div>

        {success && <p role="status" className="mt-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Data berhasil disimpan.</p>}
        {errorKey && <p role="alert" className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{messages[errorKey] ?? "Terjadi kesalahan."}</p>}
        {query.warning === "audit" && <p role="alert" className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Data tersimpan, tetapi audit log gagal dicatat.</p>}

        <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">Konten & susunan halaman</h2>
              <p className="mt-1 text-sm text-muted">Atur bagian-bagian undangan dengan form terstruktur. Urutan di sini menjadi urutan section pada halaman publik.</p>
            </div>
            {isDraft && invitation.template_version_id && sections?.length === 0 && (templateSections?.length ?? 0) > 0 && (
              <form action={initializeInvitationSections}>
                <input type="hidden" name="invitation_id" value={id} />
                <button className="rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-stone-700">Muat section dari template</button>
              </form>
            )}
          </div>

          {!sections?.length && <p className="mt-5 rounded-xl bg-stone-50 p-4 text-sm text-muted">Belum ada section. Muat susunan dari template atau tambahkan bagian secara manual.</p>}

          <div className="mt-5 space-y-4">
            {sections?.map((section, index) => {
              const definition = getSectionDefinition(section.section_type);
              return (
                <article key={section.id} className="rounded-xl border border-stone-200 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">{definition?.label ?? section.section_type}</p>
                      <p className="mt-1 text-xs text-muted">{section.section_key} · Urutan {index + 1}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={section.is_enabled ? "rounded-full bg-emerald-50 px-2.5 py-1 text-xs text-emerald-700" : "rounded-full bg-stone-100 px-2.5 py-1 text-xs text-stone-600"}>{section.is_enabled ? "Aktif" : "Nonaktif"}</span>
                      {isDraft && <>
                        <form action={moveInvitationSection}>
                          <input type="hidden" name="invitation_id" value={id} /><input type="hidden" name="section_id" value={section.id} /><input type="hidden" name="direction" value="up" />
                          <button disabled={index === 0} aria-label="Pindah ke atas" className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm disabled:opacity-40">↑</button>
                        </form>
                        <form action={moveInvitationSection}>
                          <input type="hidden" name="invitation_id" value={id} /><input type="hidden" name="section_id" value={section.id} /><input type="hidden" name="direction" value="down" />
                          <button disabled={index === sections.length - 1} aria-label="Pindah ke bawah" className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm disabled:opacity-40">↓</button>
                        </form>
                        <form action={toggleInvitationSection}>
                          <input type="hidden" name="invitation_id" value={id} /><input type="hidden" name="section_id" value={section.id} /><input type="hidden" name="is_enabled" value={String(!section.is_enabled)} />
                          <button className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm">{section.is_enabled ? "Nonaktifkan" : "Aktifkan"}</button>
                        </form>
                      </>}
                    </div>
                  </div>
                  {definition ? (
                    <>
                      <p className="mt-2 text-sm text-muted">{definition.description}</p>
                      {isDraft ? (
                        <form action={updateInvitationSection} className="mt-4 grid gap-4 sm:grid-cols-2">
                          <input type="hidden" name="invitation_id" value={id} /><input type="hidden" name="section_id" value={section.id} />
                          {definition.fields.map((field) => (
                            <label key={field.key} className={field.kind === "textarea" ? "block text-sm font-medium sm:col-span-2" : "block text-sm font-medium"}>
                              {field.label}
                              {field.kind === "textarea" ? (
                                <textarea name={`content_${field.key}`} rows={3} maxLength={4000} defaultValue={contentValue(section.content, field.key, definition.defaults[field.key] ?? "")} placeholder={field.placeholder} className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3" />
                              ) : (
                                <input name={`content_${field.key}`} type={field.kind === "url" ? "url" : "text"} maxLength={1000} defaultValue={contentValue(section.content, field.key, definition.defaults[field.key] ?? "")} placeholder={field.placeholder} className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3" />
                              )}
                            </label>
                          ))}
                          <div className="sm:col-span-2"><button className="rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-stone-700">Simpan section</button></div>
                        </form>
                      ) : <p className="mt-3 text-sm text-muted">Editor dikunci karena undangan tidak lagi berstatus draft.</p>}
                    </>
                  ) : <p className="mt-3 text-sm text-amber-700">Tipe section ini belum didukung editor, sehingga kontennya tidak dapat diubah di sini.</p>}
                </article>
              );
            })}
          </div>

          {isDraft && <form action={addInvitationSection} className="mt-6 flex flex-col gap-3 border-t border-stone-100 pt-5 sm:flex-row">
            <input type="hidden" name="invitation_id" value={id} />
            <select name="section_type" required defaultValue="hero" className="min-w-0 flex-1 rounded-xl border border-stone-300 bg-white px-3 py-3">
              {SECTION_DEFINITIONS.map((definition) => <option key={definition.type} value={definition.type}>{definition.label}</option>)}
            </select>
            <button className="rounded-xl border border-stone-300 px-5 py-3 text-sm font-semibold hover:bg-stone-50">+ Tambah section</button>
          </form>}
        </section>

        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <section className="h-fit rounded-2xl border border-stone-200 bg-white p-6">
            <h2 className="text-lg font-semibold">Informasi undangan</h2>
            <p className="mt-1 text-sm text-muted">Judul dan alamat unik undangan.</p>
            {isDraft ? (
              <form action={updateInvitationBasics} className="mt-6 space-y-4">
                <input type="hidden" name="invitation_id" value={id} />
                <label className="block text-sm font-medium">Judul undangan
                  <input name="title" required maxLength={200} defaultValue={invitation.title} className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3" />
                </label>
                <label className="block text-sm font-medium">Slug / URL
                  <input name="slug" required maxLength={100} defaultValue={invitation.slug} className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3" />
                  <span className="mt-1 block text-xs text-muted">Huruf kecil, angka, dan tanda hubung. Contoh: andi-dina.</span>
                </label>
                <button className="w-full rounded-xl bg-ink px-5 py-3 font-semibold text-white hover:bg-stone-700">Simpan informasi</button>
              </form>
            ) : <p className="mt-5 text-sm text-muted">Edit draft ditutup setelah status berubah dari draft.</p>}
            <div className="mt-6 border-t border-stone-100 pt-4 text-xs text-muted">Dibuat {dateLabel(invitation.created_at)}</div>
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-6">
            <h2 className="text-lg font-semibold">Tokoh / orang dalam undangan</h2>
            <p className="mt-1 text-sm text-muted">Mempelai, orang tua, anak, wisudawan, atau tokoh acara lainnya.</p>
            <div className="mt-5 space-y-3">
              {!people?.length ? <p className="rounded-xl bg-stone-50 p-4 text-sm text-muted">Belum ada data orang.</p> : people.map((person) => {
                const profile = person.profile;
                const label = typeof profile === "object" && profile !== null && "label" in profile && typeof profile.label === "string" ? profile.label : null;
                return <article key={person.id} className="rounded-xl border border-stone-100 p-4"><p className="font-medium">{person.name}</p><p className="mt-1 text-xs text-muted">{person.person_type}{label ? " · " + label : ""}</p></article>;
              })}
            </div>
            {isDraft && <form action={addInvitationPerson} className="mt-6 space-y-3 border-t border-stone-100 pt-5">
              <input type="hidden" name="invitation_id" value={id} />
              <label className="block text-sm font-medium">Jenis / peran
                <input name="person_type" required maxLength={60} placeholder="Contoh: bride, groom, orang_tua" className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3" />
              </label>
              <label className="block text-sm font-medium">Nama
                <input name="name" required maxLength={180} placeholder="Nama lengkap" className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3" />
              </label>
              <label className="block text-sm font-medium">Keterangan singkat
                <input name="label" maxLength={100} placeholder="Contoh: Putra pertama Bapak..." className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3" />
              </label>
              <button className="w-full rounded-xl border border-stone-300 px-5 py-3 text-sm font-semibold hover:bg-stone-50">Tambah orang</button>
            </form>}
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-6 lg:col-span-2">
            <h2 className="text-lg font-semibold">Jadwal dan lokasi acara</h2>
            <p className="mt-1 text-sm text-muted">Akad, resepsi, acara utama, atau rangkaian kegiatan lainnya.</p>
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {!schedules?.length ? <p className="rounded-xl bg-stone-50 p-4 text-sm text-muted">Belum ada jadwal acara.</p> : schedules.map((schedule) => (
                <article key={schedule.id} className="rounded-xl border border-stone-100 p-4">
                  <p className="font-medium">{schedule.title}</p>
                  <p className="mt-1 text-sm text-muted">{dateLabel(schedule.start_at)}{schedule.end_at ? " – " + dateLabel(schedule.end_at) : ""}</p>
                  {schedule.location && <p className="mt-1 text-sm">{schedule.location}</p>}
                  {schedule.address && <p className="mt-1 text-sm text-muted">{schedule.address}</p>}
                  {schedule.map_url && <a href={schedule.map_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-medium text-accent">Buka peta ↗</a>}
                </article>
              ))}
            </div>
            {isDraft && <form action={addEventSchedule} className="mt-6 grid gap-4 border-t border-stone-100 pt-6 md:grid-cols-2">
              <input type="hidden" name="invitation_id" value={id} />
              <label className="block text-sm font-medium">Nama acara *
                <input name="title" required maxLength={160} placeholder="Akad Nikah" className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3" />
              </label>
              <label className="block text-sm font-medium">Mulai *
                <input name="start_at" type="datetime-local" required className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3" />
              </label>
              <label className="block text-sm font-medium">Selesai
                <input name="end_at" type="datetime-local" className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3" />
              </label>
              <label className="block text-sm font-medium">Nama tempat
                <input name="location" maxLength={180} placeholder="Gedung / rumah" className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3" />
              </label>
              <label className="block text-sm font-medium md:col-span-2">Alamat lengkap
                <textarea name="address" maxLength={500} rows={2} className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3" />
              </label>
              <label className="block text-sm font-medium md:col-span-2">URL Google Maps
                <input name="map_url" type="url" maxLength={1000} placeholder="https://maps.google.com/..." className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3" />
              </label>
              <label className="block text-sm font-medium md:col-span-2">Catatan
                <textarea name="notes" maxLength={1000} rows={2} className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3" />
              </label>
              <div className="md:col-span-2"><button className="w-full rounded-xl bg-ink px-5 py-3 font-semibold text-white hover:bg-stone-700">Tambah jadwal</button></div>
            </form>}
          </section>
        </div>
      </div>
    </main>
  );
}
