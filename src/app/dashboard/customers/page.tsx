import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createCustomer } from "./actions";

const errors: Record<string, string> = {
  name: "Nama pelanggan wajib diisi.",
  email: "Format email tidak valid.",
  save: "Data pelanggan gagal disimpan. Periksa koneksi lalu coba lagi.",
};

export const dynamic = "force-dynamic";

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; created?: string; warning?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data: customers, error: listError } = await supabase
    .from("customers")
    .select("id, name, phone, email, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <main className="min-h-screen">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Website Undangan</p>
            <p className="mt-1 font-semibold">Manajemen pelanggan</p>
          </div>
          <Link href="/dashboard" className="rounded-lg border border-stone-300 px-4 py-2 text-sm hover:bg-stone-50">← Dashboard</Link>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section>
          <div>
            <p className="text-sm text-muted">Database pelanggan</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">Pelanggan</h1>
            <p className="mt-2 text-sm text-muted">Data kontak pemesan undangan dikelola secara internal.</p>
          </div>

          {params.created && <p role="status" className="mt-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Pelanggan berhasil ditambahkan.</p>}
          {params.warning === "audit" && <p role="alert" className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Pelanggan tersimpan, tetapi pencatatan audit gagal. Periksa audit log.</p>}
          {params.error && <p role="alert" className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{errors[params.error] ?? "Terjadi kesalahan."}</p>}
          {listError && <p role="alert" className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">Daftar pelanggan gagal dimuat.</p>}

          <div className="mt-6 overflow-hidden rounded-2xl border border-stone-200 bg-white">
            <div className="border-b border-stone-200 px-5 py-4">
              <h2 className="font-semibold">Daftar pelanggan</h2>
              <p className="mt-1 text-xs text-muted">Menampilkan maksimal 100 data terbaru.</p>
            </div>
            {!customers?.length ? (
              <p className="px-5 py-10 text-center text-sm text-muted">Belum ada pelanggan. Tambahkan data pertama melalui formulir.</p>
            ) : (
              <div className="divide-y divide-stone-100">
                {customers.map((customer) => (
                  <article key={customer.id} className="px-5 py-4">
                    <p className="font-medium">{customer.name}</p>
                    <p className="mt-1 text-sm text-muted">{customer.phone || "Nomor telepon belum diisi"}{customer.email ? ` · ${customer.email}` : ""}</p>
                    <p className="mt-1 text-xs text-muted">{new Date(customer.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        <aside className="h-fit rounded-2xl border border-stone-200 bg-white p-6">
          <h2 className="text-lg font-semibold">Tambah pelanggan</h2>
          <p className="mt-1 text-sm leading-6 text-muted">Simpan data pemesan sebelum membuat undangan.</p>
          <form action={createCustomer} className="mt-6 space-y-4">
            <label className="block text-sm font-medium">Nama lengkap <span className="text-red-600">*</span>
              <input name="name" required maxLength={160} className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3 outline-none focus:border-accent" placeholder="Nama pelanggan" />
            </label>
            <label className="block text-sm font-medium">Nomor WhatsApp
              <input name="phone" maxLength={40} inputMode="tel" className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3 outline-none focus:border-accent" placeholder="08xxxxxxxxxx" />
            </label>
            <label className="block text-sm font-medium">Email
              <input name="email" type="email" maxLength={254} className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3 outline-none focus:border-accent" placeholder="nama@email.com" />
            </label>
            <label className="block text-sm font-medium">Alamat
              <textarea name="address" maxLength={500} rows={2} className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3 outline-none focus:border-accent" placeholder="Alamat (opsional)" />
            </label>
            <label className="block text-sm font-medium">Catatan internal
              <textarea name="notes" maxLength={2000} rows={3} className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-3 outline-none focus:border-accent" placeholder="Catatan tambahan (opsional)" />
            </label>
            <button className="w-full rounded-xl bg-ink px-5 py-3 font-semibold text-white hover:bg-stone-700">Simpan pelanggan</button>
          </form>
        </aside>
      </div>
    </main>
  );
}
