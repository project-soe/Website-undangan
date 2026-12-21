import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createInvitation } from "../actions";

const errors: Record<string, string> = {
  invalid: "Lengkapi data wajib dan periksa format slug.",
  customer: "Pelanggan tidak ditemukan atau tidak dapat diakses.",
  event: "Jenis acara tidak ditemukan atau sedang nonaktif.",
  template: "Versi template tidak ditemukan, belum dipublikasikan, atau tidak aktif.",
  compatibility: "Template tersebut tidak tersedia untuk jenis acara yang dipilih.",
  duplicate: "Slug sudah digunakan. Coba slug lain.",
  save: "Undangan gagal dibuat. Periksa koneksi lalu coba lagi.",
};

export const dynamic = "force-dynamic";

export default async function NewInvitationPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const supabase = await createSupabaseServerClient();

  const [customersResult, eventsResult, templatesResult, versionsResult, mappingsResult] = await Promise.all([
    supabase.from("customers").select("id, name").order("name").limit(500),
    supabase.from("event_types").select("id, name, slug").eq("is_active", true).order("name"),
    supabase.from("templates").select("id, name, category").eq("is_active", true).order("name"),
    supabase.from("template_versions").select("id, template_id, version").eq("status", "published").order("version", { ascending: false }),
    supabase.from("template_event_types").select("template_id, event_type_id"),
  ]);

  const loadFailed = Boolean(customersResult.error || eventsResult.error || templatesResult.error || versionsResult.error || mappingsResult.error);
  const customers = customersResult.data ?? [];
  const events = eventsResult.data ?? [];
  const templates = templatesResult.data ?? [];
  const versions = versionsResult.data ?? [];
  const mappings = mappingsResult.data ?? [];

  const templateOptions = versions.flatMap((version) => {
    const template = templates.find((item) => item.id === version.template_id);
    if (!template) return [];
    const hasActiveEventMapping = mappings.some((mapping) =>
      mapping.template_id === template.id && events.some((event) => event.id === mapping.event_type_id)
    );
    if (template.category !== "universal" && !hasActiveEventMapping) return [];
    return [{
      value: version.id,
      label: `${template.name} · v${version.version} · ${template.category === "universal" ? "Universal" : "Khusus acara"}`,
    }];
  });

  return (
    <main className="min-h-screen">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Website Undangan</p><p className="mt-1 font-semibold">Buat undangan</p></div>
          <Link href="/dashboard/invitations" className="rounded-lg border border-stone-300 px-4 py-2 text-sm hover:bg-stone-50">← Daftar undangan</Link>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-6 py-10">
        <p className="text-sm text-muted">Langkah pertama</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Buat undangan baru</h1>
        <p className="mt-2 text-sm leading-6 text-muted">Pilih pelanggan, jenis acara, dan template. Undangan akan dibuat sebagai draft dan belum bisa diakses publik.</p>

        {params.error && <p role="alert" className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{errors[params.error] ?? "Terjadi kesalahan."}</p>}
        {loadFailed && <p role="alert" className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">Data formulir gagal dimuat. Periksa koneksi Supabase dan hak akses admin.</p>}

        <form action={createInvitation} className="mt-8 space-y-6 rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
          <label className="block text-sm font-medium">Pelanggan <span className="text-red-600">*</span>
            <select name="customer_id" required defaultValue="" disabled={loadFailed || customers.length === 0} className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-3 py-3 outline-none focus:border-accent">
              <option value="" disabled>Pilih pelanggan</option>
              {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
            </select>
            {customers.length === 0 && <span className="mt-1 block text-xs text-muted">Tambahkan pelanggan terlebih dahulu.</span>}
          </label>

          <label className="block text-sm font-medium">Jenis acara <span className="text-red-600">*</span>
            <select name="event_type_id" required defaultValue="" disabled={loadFailed || events.length === 0} className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-3 py-3 outline-none focus:border-accent">
              <option value="" disabled>Pilih jenis acara</option>
              {events.map((event) => <option key={event.id} value={event.id}>{event.name}</option>)}
            </select>
          </label>

          <label className="block text-sm font-medium">Judul undangan <span className="text-red-600">*</span>
            <input name="title" required maxLength={200} className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3 outline-none focus:border-accent" placeholder="Contoh: Pernikahan Andi & Sinta" />
          </label>

          <label className="block text-sm font-medium">Slug / alamat undangan
            <input name="slug" maxLength={100} pattern="[a-zA-Z0-9]+([a-zA-Z0-9-]*[a-zA-Z0-9]+)?" className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3 outline-none focus:border-accent" placeholder="Kosongkan untuk dibuat otomatis" />
            <span className="mt-1 block text-xs font-normal text-muted">Gunakan huruf, angka, dan tanda hubung. Slug otomatis diberi akhiran unik.</span>
          </label>

          <label className="block text-sm font-medium">Template (opsional)
            <select name="template_version_id" defaultValue="" disabled={loadFailed} className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-3 py-3 outline-none focus:border-accent">
              <option value="">Belum memilih template</option>
              {templateOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
            <span className="mt-1 block text-xs font-normal text-muted">Hanya versi template yang sudah dipublikasikan dan sesuai jenis acara yang ditampilkan.</span>
          </label>

          <div className="rounded-xl bg-stone-50 p-4 text-sm leading-6 text-muted">
            Status awal: <strong className="text-ink">Draft</strong>. Membuat draft tidak menerbitkan halaman publik. Proses editor dan publish akan disediakan pada tahap berikutnya.
          </div>

          <button disabled={loadFailed || customers.length === 0 || events.length === 0} className="w-full rounded-xl bg-ink px-5 py-3 font-semibold text-white hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-50">Buat draft undangan</button>
        </form>
      </div>
    </main>
  );
}
