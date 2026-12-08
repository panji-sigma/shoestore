import Logo from '../components/Logo'

export default function SetupNotice() {
  return (
    <div className="grid min-h-screen place-items-center bg-bone-100 p-6">
      <div className="card w-full max-w-xl p-8">
        <Logo />
        <h1 className="mt-6 font-display text-4xl">Supabase belum dikonfigurasi</h1>
        <p className="mt-2 text-sm text-ink/70">
          ShoeStore membutuhkan project Supabase milik Anda (database, storage, dan autentikasi). Ikuti langkah berikut:
        </p>
        <ol className="mt-5 list-decimal space-y-2 pl-5 text-sm text-ink/80">
          <li>Buat project di supabase.com, lalu jalankan file SQL di <code className="rounded bg-bone-200 px-1">supabase/migrations</code> (001 → 005) dan <code className="rounded bg-bone-200 px-1">supabase/seed.sql</code> lewat SQL Editor.</li>
          <li>Salin <code className="rounded bg-bone-200 px-1">.env.example</code> menjadi <code className="rounded bg-bone-200 px-1">.env</code>.</li>
          <li>Isi <code className="rounded bg-bone-200 px-1">VITE_SUPABASE_URL</code> dan <code className="rounded bg-bone-200 px-1">VITE_SUPABASE_ANON_KEY</code> dari Project Settings → API.</li>
          <li>Restart <code className="rounded bg-bone-200 px-1">npm run dev</code>.</li>
        </ol>
        <p className="mt-5 text-xs text-ink/50">Panduan lengkap ada di README.md.</p>
      </div>
    </div>
  )
}
