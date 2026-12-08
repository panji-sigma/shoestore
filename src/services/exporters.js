import { rupiah, monthLabel, dateOnly } from '../utils/format'

const periodLabel = (p, group) => (group === 'month' ? monthLabel(p) : dateOnly(p + 'T00:00:00Z'))

export async function exportReportPdf({ from, to, group, report }) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const doc = new jsPDF()
  doc.setFontSize(16)
  doc.text('Laporan Penjualan ShoeStore', 14, 18)
  doc.setFontSize(10)
  doc.text(`Periode: ${from} s/d ${to}`, 14, 25)
  doc.text(`Dicetak: ${new Date().toLocaleString('id-ID')}`, 14, 30)

  autoTable(doc, {
    startY: 36,
    head: [['Ringkasan', 'Nilai']],
    body: [
      ['Total penjualan', rupiah(report.summary.total_sales)],
      ['Jumlah transaksi', String(report.summary.transactions)],
      ['Item terjual', String(report.summary.items_sold)],
    ],
    theme: 'grid',
    headStyles: { fillColor: [11, 11, 12] },
  })

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 8,
    head: [[group === 'month' ? 'Bulan' : 'Tanggal', 'Transaksi', 'Pendapatan']],
    body: report.series.map((r) => [periodLabel(r.period, group), String(r.orders), rupiah(r.revenue)]),
    theme: 'striped',
    headStyles: { fillColor: [11, 11, 12] },
  })

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 8,
    head: [['Produk terlaris', 'Terjual', 'Pendapatan']],
    body: report.top.map((r) => [r.product_name, String(r.quantity), rupiah(r.revenue)]),
    theme: 'striped',
    headStyles: { fillColor: [180, 137, 74] },
  })

  doc.save(`laporan-penjualan_${from}_${to}.pdf`)
}

export async function exportReportXlsx({ from, to, group, report }) {
  const XLSX = await import('xlsx')
  const wb = XLSX.utils.book_new()

  const summary = [
    ['Laporan Penjualan ShoeStore'],
    [`Periode: ${from} s/d ${to}`],
    [],
    ['Total penjualan (IDR)', Number(report.summary.total_sales)],
    ['Jumlah transaksi', Number(report.summary.transactions)],
    ['Item terjual', Number(report.summary.items_sold)],
  ]
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summary), 'Ringkasan')

  const series = [
    [group === 'month' ? 'Bulan' : 'Tanggal', 'Transaksi', 'Pendapatan (IDR)'],
    ...report.series.map((r) => [r.period, r.orders, r.revenue]),
  ]
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(series), group === 'month' ? 'Bulanan' : 'Harian')

  const top = [['Produk', 'Terjual', 'Pendapatan (IDR)'], ...report.top.map((r) => [r.product_name, r.quantity, r.revenue])]
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(top), 'Produk Terlaris')

  XLSX.writeFile(wb, `laporan-penjualan_${from}_${to}.xlsx`)
}
