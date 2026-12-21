import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <section className="w-full max-w-xl rounded-3xl border border-stone-200 bg-white p-10 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-accent">Website Undangan</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight">Satu platform, berbagai momen.</h1>
        <p className="mt-4 leading-7 text-muted">Kelola undangan pernikahan, khitanan, aqiqah, ulang tahun, wisuda, syukuran, dan reuni dari satu panel admin.</p>
        <Link href="/login" className="mt-8 inline-flex rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white hover:bg-stone-700">Masuk sebagai admin</Link>
      </section>
    </main>
  );
}
