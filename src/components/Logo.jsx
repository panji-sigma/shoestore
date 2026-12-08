import { Link } from 'react-router-dom'
import { cx } from '../utils/format'

export default function Logo({ to = '/', light = false, className }) {
  return (
    <Link to={to} className={cx('inline-flex items-center gap-2.5', className)} aria-label="ShoeStore - beranda">
      <svg viewBox="0 0 64 64" className="h-8 w-8" aria-hidden="true">
        <rect width="64" height="64" rx="14" fill={light ? '#f6f4ef' : '#0b0b0c'} />
        <path d="M12 40 L12 28 Q12 24 17 23 L27 22 Q30 28 37 29 L45 30 Q52 32 52 38 L52 40 Z" fill={light ? '#0b0b0c' : '#f6f4ef'} />
        <rect x="12" y="40" width="40" height="5" rx="2.5" fill="#b4894a" />
      </svg>
      <span className={cx('font-display text-[26px] leading-none tracking-tight', light ? 'text-white' : 'text-ink')}>
        Shoe<span className="text-brass">Store</span>
      </span>
    </Link>
  )
}
