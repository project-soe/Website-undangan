import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { signOut } from "./actions";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const admin = await requireAdmin();
  const supabase = await createSupabaseServerClient();

  const [invitations, customers, templates, eventTypes] = await Promise.all([
    supabase.from("invitations").select("id", { count: "exact", head: true }),
    supabase.from("customers").select("id", { count: "exact", head: true }),
    supabase.from("templates").select("id", { count: "exact", head: true }).eq("is_active", true),
    supabase.from("event_types").select("id", { count: "exact", head: true }).eq("is_active", true),
  ]);

  const stats = [
    { label: "Total undangan", value: invitations.count ?? 0 },
    { label: "Pelanggan", value: customers.count ?? 0 },
    { label: "Template aktif", value: templates.count ?? 0 },
    { label: "Jenis acara aktif", value: eventTypes.count ?? 0 },
  ];

  return (
    <main className="min-h-screen">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Website Undangan</p><p className="mt-1 font-semibold">Admin workspace</p></div>
          <form action={signOut}><button className="rounded-lg border border-stone-300 px-4 py-2 text-sm hover:bg-stone-50">Keluar</button></form>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-6 py-10">
        <p className="text-sm text-muted">Selamat datang, {admin.name} · {admin.role.replace("_", " ")}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Dashboard</h1>
        <p className="mt-2 text-muted">Ringkasan aktivitas platform undangan digital.</p>
        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => <article key={stat.label} className="rounded-2xl border border-stone-200 bg-white p-6"><p className="text-sm text-muted">{stat.label}</p><p className="mt-3 text-3xl font-semibold">{stat.value}</p></article>)}
        </section>
        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link href="/dashboard/customers" className="rounded-2xl border border-stone-200 bg-white p-6 transition hover:border-stone-400">
            <p className="font-semibold">Manajemen pelanggan</p>
            <p className="mt-2 text-sm leading-6 text-muted">Tambah dan lihat data kontak pelanggan yang memesan undangan.</p>
            <span className="mt-4 inline-block text-sm font-semibold text-accent">Buka pelanggan →</span>
          </Link>
          <Link href="/dashboard/event-types" className="rounded-2xl border border-stone-200 bg-white p-6 transition hover:border-stone-400">
            <p className="font-semibold">Jenis acara</p>
            <p className="mt-2 text-sm leading-6 text-muted">Kelola katalog jenis acara dan status ketersediaannya.</p>
            <span className="mt-4 inline-block text-sm font-semibold text-accent">Kelola jenis acara →</span>
          </Link>
          <Link href="/dashboard/templates" className="rounded-2xl border border-stone-200 bg-white p-6 transition hover:border-stone-400">
            <p className="font-semibold">Manajemen template</p>
            <p className="mt-2 text-sm leading-6 text-muted">Kelola katalog, versi template, sistem desain, dan susunan section.</p>
            <span className="mt-4 inline-block text-sm font-semibold text-accent">Kelola template →</span>
          </Link>
          <Link href="/dashboard/invitations" className="rounded-2xl border border-stone-200 bg-white p-6 transition hover:border-stone-400">
            <p className="font-semibold">Manajemen undangan</p>
            <p className="mt-2 text-sm leading-6 text-muted">Buat draft undangan dan hubungkan dengan pelanggan, jenis acara, serta template.</p>
            <span className="mt-4 inline-block text-sm font-semibold text-accent">Buka undangan →</span>
          </Link>
        </section>
      </div>
    </main>
  );
}
