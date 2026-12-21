import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function InvitationsPage({
  searchParams,
}: {
  searchParams: Promise<{ warning?: string; created?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data: invitations, error } = await supabase
    .from("invitations")
    .select("id, title, slug, status, created_at, customers(name), event_types(name)")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <main className="min-h-screen">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Website Undangan</p><p className="mt-1 font-semibold">Manajemen undangan</p></div>
          <Link href="/dashboard" className="rounded-lg border border-stone-300 px-4 py-2 text-sm hover:bg-stone-50">← Dashboard</Link>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm text-muted">Semua proyek undangan</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">Daftar undangan</h1>
            <p className="mt-2 text-sm text-muted">Kelola draft dan undangan yang sudah diterbitkan.</p>
          </div>
          <Link href="/dashboard/invitations/new" className="rounded-xl bg-ink px-5 py-3 text-center text-sm font-semibold text-white hover:bg-stone-700">+ Buat undangan</Link>
        </div>

        {params.created && <p role="status" className="mt-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Draft undangan berhasil dibuat.</p>}
        {params.warning === "audit" && <p role="alert" className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Undangan berhasil dibuat, tetapi audit log gagal dicatat.</p>}
        {error && <p role="alert" className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">Daftar undangan gagal dimuat.</p>}

        <section className="mt-8 overflow-hidden rounded-2xl border border-stone-200 bg-white">
          <div className="border-b border-stone-200 px-5 py-4">
            <h2 className="font-semibold">Undangan terbaru</h2>
            <p className="mt-1 text-xs text-muted">Maksimal 100 data terbaru.</p>
          </div>
          {!invitations?.length ? (
            <div className="px-5 py-14 text-center">
              <p className="font-medium">Belum ada undangan</p>
              <p className="mt-2 text-sm text-muted">Buat draft pertama dari data pelanggan yang sudah tersedia.</p>
              <Link href="/dashboard/invitations/new" className="mt-5 inline-block text-sm font-semibold text-accent">Buat undangan pertama →</Link>
            </div>
          ) : (
            <div className="divide-y divide-stone-100">
              {invitations.map((invitation) => {
                const customer = Array.isArray(invitation.customers) ? invitation.customers[0] : invitation.customers;
                const eventType = Array.isArray(invitation.event_types) ? invitation.event_types[0] : invitation.event_types;
                return (
                  <article key={invitation.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="font-medium">{invitation.title}</p>
                      <p className="mt-1 text-sm text-muted">{customer?.name ?? "Pelanggan"} · {eventType?.name ?? "Jenis acara"}</p>
                      <p className="mt-1 text-xs text-muted">/{invitation.slug}</p>\n                      <Link href={`/dashboard/invitations/${invitation.id}`} className="mt-2 inline-block text-sm font-semibold text-accent">Buka editor →</Link>
                    </div>
                    <span className={invitation.status === "published" ? "w-fit rounded-full bg-emerald-50 px-3 py-1 text-xs text-emerald-700" : "w-fit rounded-full bg-stone-100 px-3 py-1 text-xs text-stone-700"}>
                      {invitation.status === "published" ? "Published" : invitation.status === "archived" ? "Archived" : "Draft"}
                    </span>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
