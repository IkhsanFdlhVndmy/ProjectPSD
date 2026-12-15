import { useState } from 'react'
import { ArrowRight, X } from 'lucide-react'
import { Card, ClusterChip, Legend } from './common.jsx'
import KpiRow from './KpiRow.jsx'
import ClusterMap from './ClusterMap.jsx'
import PriorityList from './PriorityList.jsx'
import { MAKNA, URUTAN_CLUSTER } from '../util.js'

const LANGKAH = [
  ['Lihat kondisi nasional', 'Empat angka utama di bawah ini'],
  ['Temukan provinsi prioritas', 'Titik merah di peta paling mendesak'],
  ['Klik provinsi', 'Muncul rekomendasi tindakan'],
]

export default function Beranda({ data, selected, onSelect, onNav }) {
  const [panduan, setPanduan] = useState(() => localStorage.getItem('panduan-tutup') !== '1')
  const cl = Object.fromEntries(data.cluster.map((c) => [c.label, c]))

  return (
    <div className="stack">
      {panduan && (
        <div className="guide">
          {LANGKAH.map(([a, b], i) => (
            <div key={a} className="guide-step">
              <span className="guide-num">{i + 1}</span>
              <span>
                <strong>{a}</strong>
                <span>{b}</span>
              </span>
            </div>
          ))}
          <button className="icon-btn" aria-label="Tutup panduan" onClick={() => { localStorage.setItem('panduan-tutup', '1'); setPanduan(false) }}>
            <X size={16} />
          </button>
        </div>
      )}

      <KpiRow data={data} />

      <div className="grid-map">
        <Card
          className="map-card"
          title="Peta kelompok provinsi"
          sub="Makin besar titik, makin mendesak"
          info="Warna menunjukkan kelompok provinsi. Ukuran titik menunjukkan skor kebutuhan bantuan 0 sampai 100. Arahkan kursor untuk melihat nama, klik untuk melihat rekomendasi."
          actions={<Legend />}
        >
          <ClusterMap provinsi={data.provinsi} selected={selected} onSelect={onSelect} />
        </Card>
        <Card
          title="Perlu didahulukan"
          sub="Klik nama provinsi untuk melihat rekomendasi"
          info="Diurutkan menurut skor kebutuhan bantuan. Skor ini menggabungkan lima indikator ruang kelas dan guru. 100 berarti paling mendesak, 0 paling baik."
        >
          <PriorityList provinsi={data.provinsi} selected={selected} onSelect={onSelect} jumlah={8} />
          <button className="link-btn" onClick={() => onNav('peringkat')}>
            Lihat semua peringkat <ArrowRight size={15} />
          </button>
        </Card>
      </div>

      <div className="section-head">
        <h2>Tiga kelompok provinsi</h2>
        <p>Provinsi dengan kondisi mirip dikelompokkan agar jenis bantuannya tepat</p>
      </div>
      <div className="grid-3">
        {URUTAN_CLUSTER.map((l) => (
          <button key={l} className="card group-card" onClick={() => onNav('kelompok')}>
            <span className="group-top">
              <ClusterChip label={l} />
              <strong>{cl[l].jumlah_provinsi} provinsi</strong>
            </span>
            <span className="group-block">
              <span className="eyebrow">Masalah utama</span>
              <strong>{MAKNA[l].masalah}</strong>
            </span>
            <span className="group-block soft">
              <span className="eyebrow">Yang perlu dilakukan</span>
              <strong>{MAKNA[l].aksi}</strong>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
