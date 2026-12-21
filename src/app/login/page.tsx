import Link from "next/link";
import { signIn } from "./actions";

const messages: Record<string, string> = {
  missing: "Email dan password wajib diisi.",
  credentials: "Email atau password tidak sesuai.",
  admin: "Akun ini belum terdaftar sebagai admin aktif.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-8 shadow-sm">
        <Link href="/" className="text-sm text-muted hover:text-ink">← Beranda</Link>
        <p className="mt-8 text-xs font-semibold uppercase tracking-[0.22em] text-accent">Area internal</p>
        <h1 className="mt-3 text-3xl font-semibold">Masuk admin</h1>
        <p className="mt-2 text-sm leading-6 text-muted">Akses hanya untuk akun admin yang telah diaktifkan oleh pengelola platform.</p>
        {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{messages[error] ?? "Login gagal."}</p>}
        <form action={signIn} className="mt-7 space-y-4">
          <label className="block text-sm font-medium">Email
            <input name="email" type="email" autoComplete="username" required className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-accent" />
          </label>
          <label className="block text-sm font-medium">Password
            <input name="password" type="password" autoComplete="current-password" required className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-accent" />
          </label>
          <button className="w-full rounded-xl bg-ink px-5 py-3 font-semibold text-white hover:bg-stone-700">Masuk</button>
        </form>
      </section>
    </main>
  );
}
