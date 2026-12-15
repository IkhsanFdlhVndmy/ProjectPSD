import { Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { GRID, INK, INK2, SATUAN, arah, fmtFitur } from '../util.js'

// Skala warna dua arah: biru lebih baik, abu mendekati nasional, merah lebih buruk
export const TINGKAT = [
  { key: 'jauh-baik', label: 'Jauh lebih baik', warna: '#257de0' },
  { key: 'baik', label: 'Lebih baik', warna: '#93bdf0' },
  { key: 'dekat', label: 'Mendekati nasional', warna: '#c4c9d1' },
  { key: 'buruk', label: 'Lebih buruk', warna: '#f0a0a0' },
  { key: 'jauh-buruk', label: 'Jauh lebih buruk', warna: '#d93a3b' },
]

// Selisih terhadap nasional, dibagi selisih terbesar di sisi yang sama (hasil -1 sampai 1, positif berarti lebih baik)
export function tingkat(data, f, v) {
  const nas = data.nasional[f]
  const a = arah(data, f)
  const d = (v - nas) * a
  const semua = data.provinsi.map((p) => (p.indikator[f] - nas) * a)
  const maks = d >= 0 ? Math.max(...semua) : -Math.min(...semua)
  const t = maks ? d / maks : 0
  if (Math.abs(t) < 0.12) return TINGKAT[2]
  if (t > 0) return t >= 0.45 ? TINGKAT[0] : TINGKAT[1]
  return t <= -0.45 ? TINGKAT[4] : TINGKAT[3]
}

function Tip({ active, payload, f, data }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="chart-tip">
      <strong>{p.urutan}. {p.nama}</strong>
      <span>{data.label_fitur[f]}: {fmtFitur(f, p.v)}{SATUAN[f]}</span>
      <span>Nasional {fmtFitur(f, data.nasional[f])}{SATUAN[f]}</span>
      <span>{p.tingkat.label} dari rata-rata nasional</span>
      <span>Kelompok: {p.cluster}</span>
    </div>
  )
}

export function LegendTingkat() {
  return (
    <div className="legend legend-scale">
      {TINGKAT.map((t) => (
        <span key={t.key}><i style={{ background: t.warna }} />{t.label}</span>
      ))}
    </div>
  )
}

export default function RankingChart({ data, provinsi, f, selected, onSelect }) {
  // Selalu dari angka terbesar, sesuai judul indikator. Warna yang menunjukkan baik atau buruk.
  const baris = [...provinsi]
    .map((p) => ({ nama: p.nama, v: p.indikator[f], cluster: p.cluster, tingkat: tingkat(data, f, p.indikator[f]) }))
    .sort((a, b) => b.v - a.v)
    .map((b, i) => ({ ...b, urutan: i + 1 }))
  const tinggi = Math.max(220, baris.length * 22 + 40)
  return (
    <div style={{ height: tinggi }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={baris} layout="vertical" margin={{ top: 18, right: 56, left: 4, bottom: 4 }} barCategoryGap={3}>
          <CartesianGrid horizontal={false} stroke={GRID} />
          <XAxis type="number" tick={{ fill: INK2, fontSize: 11 }} axisLine={false} tickLine={false}
            tickFormatter={(v) => fmtFitur(f, v)} />
          <YAxis type="category" dataKey="nama" width={220} tick={{ fill: INK, fontSize: 12 }} axisLine={false} tickLine={false} interval={0}
            tickFormatter={(n) => `${baris.find((b) => b.nama === n)?.urutan}. ${n}`} />
          <Tooltip content={<Tip f={f} data={data} />} cursor={{ fill: 'rgba(15,23,42,0.04)' }} />
          <Bar dataKey="v" radius={[0, 4, 4, 0]} onClick={(d) => onSelect(d.nama)} style={{ cursor: 'pointer' }}>
            {baris.map((b) => (
              <Cell key={b.nama} fill={b.tingkat.warna} stroke={selected === b.nama ? INK : 'none'} strokeWidth={2} />
            ))}
            <LabelList dataKey="v" position="right" fill={INK2} fontSize={11} stroke="#fff" strokeWidth={3} paintOrder="stroke" formatter={(v) => `${fmtFitur(f, v)}${SATUAN[f]}`} />
          </Bar>
          <ReferenceLine x={data.nasional[f]} stroke={INK} strokeDasharray="4 3"
            label={{ value: `Nasional ${fmtFitur(f, data.nasional[f])}${SATUAN[f]}`, position: 'top', fill: INK, fontSize: 11 }} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
