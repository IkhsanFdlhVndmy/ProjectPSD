import { useState } from 'react'
import { CartesianGrid, LabelList, ReferenceArea, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts'
import { GRID, INK, INK2, PENDEK, SATUAN, URUTAN_CLUSTER, WARNA, arah, fmtFitur } from '../util.js'
import { Card, ClusterChip, Legend, Segmented } from './common.jsx'

const PASANGAN = [
  { id: 'guru', x: 'P_Guru_S1', y: 'Rasio_Siswa_Guru', label: 'Kualitas guru dan jumlah guru' },
  { id: 'kelas', x: 'P_RK_Baik', y: 'P_Guru_S1', label: 'Ruang kelas dan guru' },
  { id: 'dampak', x: 'P_RK_RusakBerat', y: 'APS_1000', label: 'Kelas rusak dan putus sekolah' },
]

function Tip({ active, payload, data, fx, fy }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="chart-tip">
      <strong>{p.nama}</strong>
      <span>{data.label_fitur[fx]}: {fmtFitur(fx, p.x)}{SATUAN[fx]}</span>
      <span>{data.label_fitur[fy]}: {fmtFitur(fy, p.y)}{SATUAN[fy]}</span>
      <span>{p.cluster}</span>
    </div>
  )
}

export default function ScatterCompare({ data, selected, onSelect }) {
  const [pid, setPid] = useState('guru')
  const { x: fx, y: fy } = PASANGAN.find((p) => p.id === pid)
  const titik = data.provinsi.map((p) => ({ nama: p.nama, cluster: p.cluster, x: p.indikator[fx], y: p.indikator[fy] }))
  const nx = data.nasional[fx]
  const ny = data.nasional[fy]
  const burukX = (v) => (v - nx) * arah(data, fx) < 0
  const burukY = (v) => (v - ny) * arah(data, fy) < 0
  const keduanya = titik.filter((t) => burukX(t.x) && burukY(t.y))
  const perluLabel = new Set([...keduanya.map((t) => t.nama), selected])

  // Kuadran "buruk di keduanya" diberi latar merah tipis agar langsung terlihat
  const xs = titik.map((t) => t.x)
  const ys = titik.map((t) => t.y)
  const pad = (a) => (Math.max(...a) - Math.min(...a)) * 0.06
  const dx = [Math.min(...xs) - pad(xs), Math.max(...xs) + pad(xs)]
  const dy = [Math.min(...ys) - pad(ys), Math.max(...ys) + pad(ys)]
  const areaX = arah(data, fx) === 1 ? [dx[0], nx] : [nx, dx[1]]
  const areaY = arah(data, fy) === 1 ? [dy[0], ny] : [ny, dy[1]]

  return (
    <div className="stack">
      <div className="toolbar">
        <Segmented label="Pilih perbandingan" value={pid} onChange={setPid} options={PASANGAN.map((p) => ({ value: p.id, label: p.label }))} />
      </div>
      <div className="grid-side">
        <Card
          title={`${PENDEK[fx]} dibanding ${PENDEK[fy].toLowerCase()}`}
          sub="Setiap titik adalah satu provinsi. Area merah berarti di bawah rata-rata nasional pada keduanya."
          info="Garis putus-putus adalah rata-rata nasional. Klik titik untuk melihat detail provinsi."
        >
          <div style={{ height: 460 }}>
            <ResponsiveContainer>
              <ScatterChart margin={{ top: 16, right: 30, bottom: 34, left: 10 }}>
                <CartesianGrid stroke={GRID} />
                <ReferenceArea x1={areaX[0]} x2={areaX[1]} y1={areaY[0]} y2={areaY[1]} fill="#d93a3b" fillOpacity={0.06} stroke="none" ifOverflow="hidden" />
                <XAxis type="number" dataKey="x" domain={dx} tick={{ fill: INK2, fontSize: 11 }} tickFormatter={(v) => fmtFitur(fx, v)}
                  axisLine={false} tickLine={false}
                  label={{ value: data.label_fitur[fx], position: 'bottom', offset: 14, fill: INK2, fontSize: 12 }} />
                <YAxis type="number" dataKey="y" domain={dy} tick={{ fill: INK2, fontSize: 11 }} tickFormatter={(v) => fmtFitur(fy, v)}
                  axisLine={false} tickLine={false}
                  label={{ value: data.label_fitur[fy], angle: -90, position: 'insideLeft', fill: INK2, fontSize: 12, dy: 60 }} />
                <ZAxis range={[110, 110]} />
                <ReferenceLine x={nx} stroke={INK2} strokeDasharray="4 3" />
                <ReferenceLine y={ny} stroke={INK2} strokeDasharray="4 3" />
                <Tooltip content={<Tip data={data} fx={fx} fy={fy} />} cursor={{ strokeDasharray: '3 3' }} />
                {URUTAN_CLUSTER.map((l) => (
                  <Scatter key={l} name={l} data={titik.filter((t) => t.cluster === l)} fill={WARNA[l]}
                    stroke="#fff" strokeWidth={2} onClick={(d) => onSelect(d.nama)} style={{ cursor: 'pointer' }}>
                    <LabelList dataKey="nama" position="right" offset={8}
                      content={({ x, y, value }) => perluLabel.has(value)
                        ? <text x={x + 14} y={y + 4} fontSize={11} fill={INK}>{value}</text> : null} />
                  </Scatter>
                ))}
              </ScatterChart>
            </ResponsiveContainer>
          </div>
          <Legend />
        </Card>
        <Card title="Lemah di keduanya" sub={`${keduanya.length} provinsi butuh bantuan ganda`}>
          {keduanya.length === 0 && <p className="hint">Tidak ada provinsi yang lemah di kedua indikator.</p>}
          <ul className="plain-list">
            {keduanya.sort((a, b) => a.nama.localeCompare(b.nama)).map((t) => (
              <li key={t.nama}>
                <button onClick={() => onSelect(t.nama)}>
                  <span>{t.nama}</span>
                  <ClusterChip label={t.cluster} size="sm" />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  )
}
