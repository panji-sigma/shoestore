import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Banknote, FileSpreadsheet, FileText, Receipt, ShoppingBag } from 'lucide-react'
import { ErrorState, PageLoader, StatCard } from '../../components/ui'
import { useAsync } from '../../hooks/useAsync'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useToast } from '../../contexts/ToastContext'
import { getReport } from '../../services/admin'
import { exportReportPdf, exportReportXlsx } from '../../services/exporters'
import { cx, daysAgo, errMsg, monthLabel, rupiah, shortDate, toISODate } from '../../utils/format'

const compact = (n) => new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 }).format(n)

export default function Reports() {
  useDocumentTitle('Laporan · Admin')
  const toast = useToast()
  const [from, setFrom] = useState(daysAgo(29))
  const [to, setTo] = useState(toISODate(new Date()))
  const [group, setGroup] = useState('day')
  const [exporting, setExporting] = useState('')

  const invalid = !from || !to || from > to
  const { data, loading, error, reload } = useAsync(
    () => (invalid ? Promise.resolve(null) : getReport({ from, to, group })),
    [from, to, group, invalid],
  )

  const preset = (days) => { setFrom(daysAgo(days - 1)); setTo(toISODate(new Date())) }

  const doExport = async (kind) => {
    if (!data) return
    setExporting(kind)
    try {
      const args = { from, to, group, report: data }
      await (kind === 'pdf' ? exportReportPdf(args) : exportReportXlsx(args))
      toast.success(`Laporan ${kind.toUpperCase()} diunduh`)
    } catch (e) {
      toast.error(errMsg(e))
    } finally {
      setExporting('')
    }
  }

  const label = (p) => (group === 'month' ? monthLabel(p) : shortDate(p))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="font-display text-4xl">Laporan penjualan</h1><p className="text-sm text-ink/60">Hanya pesanan lunas yang tidak dibatalkan yang dihitung sebagai penjualan.</p></div>
        <div className="flex gap-2">
          <button className="btn btn-outline" disabled={!data || Boolean(exporting)} onClick={() => doExport('pdf')}><FileText className="h-4 w-4" /> {exporting === 'pdf' ? 'Menyiapkan…' : 'Ekspor PDF'}</button>
          <button className="btn btn-outline" disabled={!data || Boolean(exporting)} onClick={() => doExport('xlsx')}><FileSpreadsheet className="h-4 w-4" /> {exporting === 'xlsx' ? 'Menyiapkan…' : 'Ekspor Excel'}</button>
        </div>
      </div>

      <div className="card flex flex-wrap items-end gap-4 p-4">
        <div><label className="label" htmlFor="from">Dari</label><input id="from" type="date" className="input" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><label className="label" htmlFor="to">Sampai</label><input id="to" type="date" className="input" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></div>
        <div className="flex gap-2">
          {[[7, '7 hari'], [30, '30 hari'], [90, '90 hari'], [365, '1 tahun']].map(([d, l]) => <button key={d} onClick={() => preset(d)} className="btn btn-ghost btn-sm">{l}</button>)}
        </div>
        <div className="ml-auto inline-flex rounded-full bg-bone-200 p-1" role="group" aria-label="Pengelompokan">
          {[['day', 'Harian'], ['month', 'Bulanan']].map(([k, l]) => (
            <button key={k} onClick={() => setGroup(k)} aria-pressed={group === k} className={cx('rounded-full px-4 py-1.5 text-sm font-semibold', group === k ? 'bg-ink text-white' : 'text-ink/60')}>{l}</button>
          ))}
        </div>
      </div>

      {invalid ? (
        <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Rentang tanggal tidak valid: tanggal awal harus sebelum atau sama dengan tanggal akhir.</p>
      ) : loading ? <PageLoader /> : error ? <ErrorState message={error} onRetry={reload} /> : data && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard icon={Banknote} label="Total penjualan" value={rupiah(data.summary.total_sales)} />
            <StatCard icon={Receipt} label="Jumlah transaksi" value={data.summary.transactions} />
            <StatCard icon={ShoppingBag} label="Item terjual" value={data.summary.items_sold} />
          </div>

          <section className="card p-6">
            <h2 className="font-display text-2xl">Grafik penjualan {group === 'month' ? 'bulanan' : 'harian'}</h2>
            {data.series.length === 0 ? <p className="py-16 text-center text-sm text-ink/50">Tidak ada penjualan pada periode ini.</p> : (
              <div className="mt-4 h-80" role="img" aria-label="Grafik pendapatan">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.series} margin={{ left: 0, right: 8, top: 8 }}>
                    <CartesianGrid stroke="#0b0b0c" strokeOpacity={0.07} vertical={false} />
                    <XAxis dataKey="period" tickFormatter={label} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={20} />
                    <YAxis tickFormatter={compact} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={44} />
                    <Tooltip formatter={(v, n) => (n === 'revenue' ? [rupiah(v), 'Pendapatan'] : [v, 'Transaksi'])} labelFormatter={label} />
                    <Bar dataKey="revenue" fill="#0b0b0c" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="card overflow-hidden">
              <h2 className="p-6 pb-3 font-display text-2xl">Produk terlaris</h2>
              {data.top.length === 0 ? <p className="px-6 pb-6 text-sm text-ink/50">Belum ada data.</p> : (
                <table className="w-full"><thead><tr className="bg-bone-50"><th className="th">#</th><th className="th">Produk</th><th className="th text-right">Terjual</th><th className="th text-right">Pendapatan</th></tr></thead>
                  <tbody className="divide-y divide-ink/5">{data.top.map((t, i) => <tr key={t.product_name}><td className="td text-ink/40">{i + 1}</td><td className="td font-semibold">{t.product_name}</td><td className="td text-right">{t.quantity}</td><td className="td text-right">{rupiah(t.revenue)}</td></tr>)}</tbody></table>
              )}
            </section>
            <section className="card overflow-hidden">
              <h2 className="p-6 pb-3 font-display text-2xl">Rincian {group === 'month' ? 'bulanan' : 'harian'}</h2>
              {data.series.length === 0 ? <p className="px-6 pb-6 text-sm text-ink/50">Belum ada data.</p> : (
                <div className="max-h-96 overflow-y-auto">
                  <table className="w-full"><thead><tr className="sticky top-0 bg-bone-50"><th className="th">{group === 'month' ? 'Bulan' : 'Tanggal'}</th><th className="th text-right">Transaksi</th><th className="th text-right">Pendapatan</th></tr></thead>
                    <tbody className="divide-y divide-ink/5">{[...data.series].reverse().map((r) => <tr key={r.period}><td className="td">{label(r.period)}</td><td className="td text-right">{r.orders}</td><td className="td text-right font-semibold">{rupiah(r.revenue)}</td></tr>)}</tbody></table>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  )
}
