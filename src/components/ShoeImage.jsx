import { useState } from 'react'
import { cx } from '../utils/format'

const FALLBACK = '/shoes/placeholder.svg'

// Gambar dengan fallback otomatis jika URL rusak / produk belum punya foto.
export default function ShoeImage({ src, alt, className, ...rest }) {
  const [failed, setFailed] = useState(false)
  return (
    <img
      src={!src || failed ? FALLBACK : src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={cx('bg-bone-200 object-cover', className)}
      {...rest}
    />
  )
}
