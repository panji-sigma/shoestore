import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { ToastProvider } from './contexts/ToastContext'
import { AuthProvider } from './contexts/AuthContext'
import { CartProvider } from './contexts/CartContext'
import { isConfigured } from './lib/supabase'
import './index.css'

// Context yang memakai Supabase hanya dipasang jika .env sudah dikonfigurasi,
// sehingga tanpa konfigurasi pengguna melihat panduan setup (bukan layar putih).
const Providers = ({ children }) =>
  isConfigured ? (
    <AuthProvider>
      <CartProvider>{children}</CartProvider>
    </AuthProvider>
  ) : (
    children
  )

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <Providers>
          <App />
        </Providers>
      </ToastProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
