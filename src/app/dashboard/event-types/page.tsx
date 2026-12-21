import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createEventType, setEventTypeActive } from "./actions";

const errors: Record<string, string> = {
  forbidden: "Akun editor hanya dapat melihat jenis acara.",
  invalid: "Nama atau data jenis acara tidak valid.",
  duplicate: "Slug jenis acara sudah digunakan. Ubah nama agar berbeda.",
  save: "Perubahan gagal disimpan. Periksa koneksi dan coba lagi.",
};

export const dynamic = "force-dynamic";

export default async function EventTypesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; created?: string; updated?: string; warning?: string }>;
}) {
  const admin = await requireAdmin();
  const params = await searchParams;
  const canManage = admin.role !== "editor";
  const supabase = await createSupabaseServerClient();
  const { data: eventTypes, error: listError } = await supabase
    .from("event_types")
    .select("id, name, slug, description, is_active, created_at")
    .order("name", { ascending: true });

  return (
    <main className="min-h-screen">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Website Undangan</p>
            <p className="mt-1 font-semibold">Jenis acara</p>
          </div>
          <Link href="/dashboard" className="rounded-lg border border-stone-300 px-4 py-2 text-sm hover:bg-stone-50">← Dashboard</Link>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section>
          <p className="text-sm text-muted">Konfigurasi katalog acara</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Jenis acara</h1>
          <p className="mt-2 text-sm text-muted">Jenis acara digunakan saat membuat undangan dan menghubungkan template.</p>

          {params.created && <p role="status" className="mt-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Jenis acara berhasil ditambahkan.</p>}
          {params.updated && <p role="status" className="mt-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Status jenis acara berhasil diperbarui.</p>}
          {params.warning === "audit" && <p role="alert" className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Data tersimpan, tetapi audit log gagal dicatat.</p>}
          {params.error && <p role="alert" className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{errors[params.error] ?? "Terjadi kesalahan."}</p>}
          {listError && <p role="alert" className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">Daftar jenis acara gagal dimuat.</p>}

          <div className="mt-6 overflow-hidden rounded-2xl border border-stone-200 bg-white">
            <div className="border-b border-stone-200 px-5 py-4">
              <h2 className="font-semibold">Katalog jenis acara</h2>
              <p className="mt-1 text-xs text-muted">{eventTypes?.length ?? 0} jenis acara terdaftar</p>
            </div>
            {!eventTypes?.length ? (
              <p className="px-5 py-10 text-center text-sm text-muted">Belum ada jenis acara.</p>
            ) : (
              <div className="divide-y divide-stone-100">
                {eventTypes.map((item) => (
                  <article key={item.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{item.name}</p>
                        <span className={item.is_active ? "rounded-full bg-emerald-50 px-2 py-1 text-xs text-emerald-700" : "rounded-full bg-stone-100 px-2 py-1 text-xs text-stone-600"}>
                          {item.is_active ? "Aktif" : "Nonaktif"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted">/{item.slug}</p>
                      {item.description && <p className="mt-2 text-sm text-muted">{item.description}</p>}
                    </div>
                    {canManage && (
                      <form action={setEventTypeActive}>
                        <input type="hidden" name="id" value={item.id} />
                        <input type="hidden" name="active" value={String(!item.is_active)} />
                        <button className="rounded-lg border border-stone-300 px-3 py-2 text-sm hover:bg-stone-50">
                          {item.is_active ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                      </form>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        <aside className="h-fit rounded-2xl border border-stone-200 bg-white p-6">
          <h2 className="text-lg font-semibold">Tambah jenis acara</h2>
          <p className="mt-1 text-sm leading-6 text-muted">Slug dibuat otomatis dari nama. Jenis acara yang sudah dipakai tidak dihapus, cukup dinonaktifkan.</p>
          {canManage ? (
            <form action={createEventType} className="mt-6 space-y-4">
              <label className="block text-sm font-medium">Nama jenis acara <span className="text-red-600">*</span>
                <input name="name" required maxLength={100} className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3 outline-none focus:border-accent" placeholder="Contoh: Tunangan" />
              </label>
              <label className="block text-sm font-medium">Deskripsi
                <textarea name="description" maxLength={500} rows={3} className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3 outline-none focus:border-accent" placeholder="Keterangan singkat (opsional)" />
              </label>
              <button className="w-full rounded-xl bg-ink px-5 py-3 font-semibold text-white hover:bg-stone-700">Simpan jenis acara</button>
            </form>
          ) : (
            <p className="mt-5 rounded-xl bg-stone-50 px-4 py-3 text-sm text-muted">Hak akses editor hanya untuk melihat katalog.</p>
          )}
        </aside>
      </div>
    </main>
  );
}
