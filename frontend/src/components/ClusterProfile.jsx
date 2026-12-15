import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react'
import { Card, ClusterChip } from './common.jsx'
import { GRID, INK, INK2, MAKNA, SATUAN, URUTAN_CLUSTER, WARNA, arah, fmt, fmtFitur, lebihBuruk } from '../util.js'

const TAMPIL = 6

function Pembagian({ cl, total }) {
  return (
    <section className="card split-card">
      <div className="split-head">
        <strong>{total} provinsi dibagi menjadi 3 kelompok</strong>
        <span>Provinsi dengan kondisi ruang kelas dan guru yang mirip masuk ke kelompok yang sama, supaya jenis bantuannya bisa disamakan.</span>
      </div>
      <div className="split-bar" role="img" aria-label={URUTAN_CLUSTER.map((l) => `${l} ${cl[l].jumlah_provinsi} provinsi`).join(', ')}>
        {URUTAN_CLUSTER.map((l) => (
          <div key={l} style={{ flexGrow: cl[l].jumlah_provinsi, background: WARNA[l] }} title={`${l}: ${cl[l].jumlah_provinsi} provinsi`} />
        ))}
      </div>
      <div className="split-legend">
        {URUTAN_CLUSTER.map((l) => (
          <span key={l}><i style={{ background: WARNA[l] }} /><b>{l}</b> {cl[l].jumlah_provinsi} provinsi</span>
        ))}
      </div>
    </section>
  )
}

function KartuKelompok({ l, c, onSelect }) {
  const [buka, setBuka] = useState(false)
  const anggota = buka ? c.anggota : c.anggota.slice(0, TAMPIL)
  const sisa = c.anggota.length - TAMPIL
  return (
    <section className="card cluster-card" style={{ borderTop: `4px solid ${WARNA[l]}` }}>
      <div className="group-top">
        <ClusterChip label={l} />
        <span className="group-count"><b>{c.jumlah_provinsi}</b> provinsi</span>
      </div>
      <div className="group-block">
        <span className="eyebrow">Masalah utama</span>
        <strong>{MAKNA[l].masalah}</strong>
      </div>
      <div className="group-block soft">
        <span className="eyebrow">Yang perlu dilakukan</span>
        <strong><ArrowRight size={14} /> {MAKNA[l].aksi}</strong>
      </div>
      <dl className="group-facts">
        <div><dt>Ruang kelas rusak berat</dt><dd>{fmt(c.total_rk_rusak_berat, 0)}</dd></div>
        <div><dt>Guru belum S1</dt><dd>{fmt(c.total_guru_kurang_s1, 0)}</dd></div>
        <div><dt>Jumlah siswa SD</dt><dd>{fmt(c.total_siswa, 0)}</dd></div>
      </dl>
      <div className="group-members">
        <span className="eyebrow">Anggota (klik untuk rekomendasi)</span>
        <div className="chips">
          {anggota.map((a) => (
            <button key={a} className="chip" onClick={() => onSelect(a)}>{a}</button>
          ))}
          {sisa > 0 && (
            <button className="chip chip-more" onClick={() => setBuka(!buka)}>
              {buka ? <>Sembunyikan <ChevronUp size={13} /></> : <>+{sisa} lainnya <ChevronDown size={13} /></>}
            </button>
          )}
        </div>
      </div>
    </section>
  )
}

function PanelTip({ active, payload, f, data }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="chart-tip">
      <strong>{p.label}</strong>
      <span>{data.label_fitur[f]}: {fmtFitur(f, p.v)}{SATUAN[f]}</span>
      <span>Nasional {fmtFitur(f, data.nasional[f])}{SATUAN[f]}</span>
      <span>{p.buruk ? 'Lebih buruk dari nasional' : 'Lebih baik dari nasional'}</span>
    </div>
  )
}

// Satu indikator: tiga batang kelompok dan garis rata-rata nasional
function Panel({ data, cl, f }) {
  const baris = URUTAN_CLUSTER.map((l) => ({ label: l, v: cl[l].rata_rata[f], buruk: lebihBuruk(data, f, cl[l].rata_rata[f]) }))
  const maks = Math.max(...baris.map((b) => b.v), data.nasional[f]) * 1.18
  const terbaik = baris.reduce((a, b) => ((b.v - a.v) * arah(data, f) > 0 ? b : a))
  return (
    <div className="panel">
      <div className="panel-head">
        <h4>{data.label_fitur[f]}</h4>
        <span className={arah(data, f) === 1 ? 'arah naik' : 'arah turun'}>
          {arah(data, f) === 1 ? 'Makin tinggi makin baik' : 'Makin rendah makin baik'}
        </span>
      </div>
      <div style={{ height: 150 }}>
        <ResponsiveContainer>
          <BarChart data={baris} layout="vertical" margin={{ top: 18, right: 54, left: 0, bottom: 0 }} barCategoryGap={8}>
            <CartesianGrid horizontal={false} stroke={GRID} />
            <XAxis type="number" domain={[0, maks]} hide />
            <YAxis type="category" dataKey="label" width={112} tick={{ fill: INK, fontSize: 12 }} axisLine={false} tickLine={false} />
            <Tooltip content={<PanelTip f={f} data={data} />} cursor={{ fill: 'rgba(15,23,42,0.04)' }} />
            <Bar dataKey="v" radius={[0, 4, 4, 0]}>
              {baris.map((b) => <Cell key={b.label} fill={WARNA[b.label]} />)}
              <LabelList dataKey="v" position="right" fill={INK} fontSize={12} formatter={(v) => `${fmtFitur(f, v)}${SATUAN[f]}`} />
            </Bar>
            <ReferenceLine x={data.nasional[f]} stroke={INK} strokeDasharray="4 3"
              label={{ value: `Nasional ${fmtFitur(f, data.nasional[f])}${SATUAN[f]}`, position: 'top', fill: INK2, fontSize: 11 }} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="panel-note">Terbaik: <b>{terbaik.label}</b></p>
    </div>
  )
}

export default function ClusterProfile({ data, onSelect }) {
  const cl = Object.fromEntries(data.cluster.map((c) => [c.label, c]))
  const pt = cl['Prioritas Tinggi'].rata_rata
  return (
    <div className="stack">
      <Pembagian cl={cl} total={data.provinsi.length} />

      <div className="grid-3 cluster-grid">
        {URUTAN_CLUSTER.map((l) => <KartuKelompok key={l} l={l} c={cl[l]} onSelect={onSelect} />)}
      </div>

      <Card title="Bagaimana kondisi tiap kelompok?"
        sub="Setiap kotak satu indikator. Batang adalah rata-rata kelompok, garis putus-putus adalah rata-rata nasional."
        info="Bandingkan panjang batang dengan garis nasional. Perhatikan label arah di kanan atas tiap kotak, karena untuk sebagian indikator angka kecil justru lebih baik.">
        <div className="panel-grid">
          {data.fitur_model.map((f) => <Panel key={f} data={data} cl={cl} f={f} />)}
          <div className="panel panel-help">
            <h4>Cara membaca</h4>
            <ol>
              <li>Lihat label arah di tiap kotak, apakah angka tinggi atau rendah yang lebih baik.</li>
              <li>Bandingkan ujung batang dengan garis putus-putus nasional.</li>
              <li>Prioritas Tinggi tertinggal di hampir semua indikator, terutama guru S1 dan siswa per guru.</li>
            </ol>
          </div>
        </div>
      </Card>

      <Card title="Apakah pengelompokan ini masuk akal?"
        sub="Dua angka ini tidak dipakai saat membentuk kelompok, jadi bisa dipakai untuk memeriksa hasilnya"
        info="Jika kelompok prioritas juga paling banyak siswa putus sekolah dan mengulang, berarti pengelompokan sejalan dengan kondisi nyata. Ini hubungan, bukan bukti sebab akibat.">
        <div className="panel-grid two">
          {data.fitur_pendukung.map((f) => <Panel key={f} data={data} cl={cl} f={f} />)}
        </div>
        <div className="insight">
          Kelompok Prioritas Tinggi memiliki angka putus sekolah sekitar {fmt(pt.APS_1000 / data.nasional.APS_1000, 1)} kali
          dan angka mengulang sekitar {fmt(pt.AM_1000 / data.nasional.AM_1000, 1)} kali rata-rata nasional.
        </div>
      </Card>
    </div>
  )
}
