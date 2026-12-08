import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { EmptyState } from '../components/ui'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export default function NotFound() {
  useDocumentTitle('Halaman tidak ditemukan')
  return (
    <div className="container-page py-16">
      <EmptyState icon={Compass} title="Halaman tidak ditemukan" description="Alamat yang Anda tuju tidak ada atau sudah dipindahkan." action={<Link to="/" className="btn btn-primary">Ke beranda</Link>} />
    </div>
  )
}
