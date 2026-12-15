import { useState } from 'react'
import { Card, ClusterFilter, Segmented } from './common.jsx'
import RankingChart, { LegendTingkat } from './RankingChart.jsx'
import { PENDEK, SATUAN, arah, fmtFitur } from '../util.js'

export default function PeringkatPage({ data, selected, onSelect }) {
  const [f, setF] = useState('P_RK_Baik')
  const [filter, setFilter] = useState('Semua')
  const fitur = [...data.fitur_model, ...data.fitur_pendukung]
  const provinsi = data.provinsi.filter((p) => filter === 'Semua' || p.cluster === filter)
  const urut = [...data.provinsi].sort((a, b) => (arah(data, f) === 1 ? a.indikator[f] - b.indikator[f] : b.indikator[f] - a.indikator[f]))
  const terburuk = urut[0]
  const terbaik = urut[urut.length - 1]
  const s = SATUAN[f]

  return (
    <div className="stack">
      <div className="toolbar">
        <Segmented label="Pilih indikator" value={f} onChange={setF} options={fitur.map((x) => ({ value: x, label: PENDEK[x] }))} />
      </div>
      <div className="mini-stats">
        <div><span>Rata-rata nasional</span><strong>{fmtFitur(f, data.nasional[f])}{s}</strong></div>
        <div className="ms-baik"><span>Kondisi terbaik</span><strong>{terbaik.nama}</strong><em>{fmtFitur(f, terbaik.indikator[f])}{s}</em></div>
        <div className="ms-buruk"><span>Kondisi terburuk</span><strong>{terburuk.nama}</strong><em>{fmtFitur(f, terburuk.indikator[f])}{s}</em></div>
      </div>
      <Card
        title={data.label_fitur[f]}
        sub={arah(data, f) === 1 ? 'Diurutkan dari angka terbesar. Makin besar makin baik, jadi yang terbaik ada di atas.' : 'Diurutkan dari angka terbesar. Makin besar makin buruk, jadi yang terburuk ada di atas.'}
        info="Warna menunjukkan posisi provinsi dibanding rata-rata nasional (garis putus-putus). Biru lebih baik, abu mendekati nasional, merah lebih buruk. Arahkan kursor untuk melihat kelompok provinsinya."
        actions={<ClusterFilter value={filter} onChange={setFilter} />}
      >
        <RankingChart data={data} provinsi={provinsi} f={f} selected={selected} onSelect={onSelect} />
        <LegendTingkat />
      </Card>
    </div>
  )
}
