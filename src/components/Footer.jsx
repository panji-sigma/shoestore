import { Link } from 'react-router-dom'
import { Clock, Mail, MapPin, Phone } from 'lucide-react'
import Logo from './Logo'
import { STORE } from '../config/store'

export default function Footer() {
  return (
    <footer className="mt-24 bg-ink text-white/70">
      <div className="container-page grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo light />
          <p className="mt-4 max-w-sm font-display text-2xl leading-snug text-white">{STORE.tagline}</p>
        </div>
        <div>
          <h4 className="eyebrow mb-4">Jelajahi</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/products" className="hover:text-white">Semua produk</Link></li>
            <li><Link to="/categories" className="hover:text-white">Kategori</Link></li>
            <li><Link to="/about" className="hover:text-white">Tentang kami</Link></li>
            <li><Link to="/account" className="hover:text-white">Akun saya</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="eyebrow mb-4">Hubungi</h4>
          <ul className="space-y-2.5 text-sm">
            <li className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brass" />{STORE.address}</li>
            <li className="flex gap-2"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-brass" />{STORE.phone}</li>
            <li className="flex gap-2"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-brass" />{STORE.email}</li>
            <li className="flex gap-2"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-brass" />{STORE.hours}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-white/40">
        © {new Date().getFullYear()} {STORE.name}. Seluruh hak dilindungi.
      </div>
    </footer>
  )
}
