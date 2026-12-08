import { Link } from 'react-router-dom'
import { Clock, Mail, MapPin, Phone } from 'lucide-react'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { STORE } from '../config/store'
import ShoeImage from '../components/ShoeImage'

export default function About() {
  useDocumentTitle('Tentang')
  return (
    <div className="container-page py-10">
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <p className="eyebrow">Tentang kami</p>
          <h1 className="mt-2 font-display text-5xl leading-[1.05] sm:text-6xl">Sepatu yang dipilih dengan teliti.</h1>
          <p className="mt-5 text-ink/70">
            {STORE.name} adalah toko sepatu online yang berfokus pada kenyamanan, kualitas bahan, dan tampilan yang tidak lekang oleh waktu. Kami menyeleksi setiap model, menyediakan informasi ukuran dan stok yang jelas, lalu mengirimkannya ke alamat Anda.
          </p>
          <p className="mt-3 text-ink/70">
            Pesanan dicatat di sistem kami secara real-time, sehingga stok yang Anda lihat adalah stok yang benar-benar tersedia.
          </p>
          <Link to="/products" className="btn btn-primary mt-7">Mulai belanja</Link>
        </div>
        <ShoeImage src="/shoes/formal.svg" alt="" className="aspect-[4/3] w-full rounded-3xl border border-ink/10" />
      </div>

      <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          [MapPin, 'Alamat', STORE.address],
          [Phone, 'Telepon', STORE.phone],
          [Mail, 'Email', STORE.email],
          [Clock, 'Jam layanan', STORE.hours],
        ].map(([Icon, t, v]) => (
          <div key={t} className="card p-5">
            <Icon className="h-5 w-5 text-brass" />
            <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-ink/50">{t}</p>
            <p className="mt-1 text-sm">{v}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
