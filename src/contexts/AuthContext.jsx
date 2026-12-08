import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthCtx = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [initializing, setInitializing] = useState(true) // menunggu sesi awal dari Supabase
  const [profileFor, setProfileFor] = useState(null) // id user yang profilnya sudah selesai dimuat

  // 1) Sesi dari Supabase Auth
  useEffect(() => {
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      setInitializing(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      // Jangan memanggil supabase di dalam callback ini (hindari deadlock); cukup set state.
      setSession(s)
      if (!s) {
        setProfile(null)
        setProfileFor(null)
      }
    })
    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [])

  // 2) Profil (termasuk role) dibaca dari database setiap sesi berubah
  const userId = session?.user?.id
  const loadProfile = useCallback(async () => {
    if (!userId) return null
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
    if (error) console.error('Gagal memuat profil', error)
    setProfile(data ?? null)
    return data
  }, [userId])

  useEffect(() => {
    if (!userId) return
    let active = true
    loadProfile().finally(() => active && setProfileFor(userId))
    return () => {
      active = false
    }
  }, [userId, loadProfile])

  // Selama sesi ada tetapi profil (role) belum termuat, anggap masih loading.
  // Ini mencegah redirect keliru (mis. admin diarahkan ke '/' sebelum role diketahui).
  const loading = initializing || (Boolean(userId) && profileFor !== userId)

  const signUp = async ({ email, password, fullName, phone }) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: fullName.trim(), phone: (phone || '').trim() } },
    })
    if (error) throw error
    // Jika konfirmasi email aktif di Supabase, session bernilai null sampai email diverifikasi.
    return { needsConfirmation: !data.session }
  }

  const signIn = async ({ email, password }) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) throw error
    return data
  }

  const signOut = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }

  const updateProfile = async (patch) => {
    const { data, error } = await supabase
      .from('profiles')
      .update({
        full_name: patch.full_name.trim(),
        phone: patch.phone?.trim() || null,
        address: patch.address?.trim() || null,
      })
      .eq('id', userId)
      .select()
      .single()
    if (error) throw error
    setProfile(data)
    return data
  }

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      loading,
      isAuthenticated: Boolean(session),
      // Hanya untuk UI. Otorisasi sebenarnya ditegakkan oleh RLS & fungsi database.
      isAdmin: profile?.role === 'admin',
      signUp,
      signIn,
      signOut,
      updateProfile,
      refreshProfile: loadProfile,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [session, profile, loading, loadProfile],
  )

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

export const useAuth = () => useContext(AuthCtx)
