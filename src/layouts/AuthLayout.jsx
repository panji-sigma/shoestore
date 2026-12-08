import { Outlet } from 'react-router-dom'
import Logo from '../components/Logo'
import { STORE } from '../config/store'

export default function AuthLayout() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-ink lg:block">
        <img src="/shoes/sneakers.svg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-20" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Logo light />
          <div>
            <p className="eyebrow">Selamat datang</p>
            <h2 className="mt-3 max-w-md font-display text-5xl leading-[1.05] text-white">{STORE.tagline}</h2>
          </div>
          <p className="text-xs text-white/40">© {new Date().getFullYear()} {STORE.name}</p>
        </div>
      </div>
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <div className="lg:hidden"><Logo /></div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
