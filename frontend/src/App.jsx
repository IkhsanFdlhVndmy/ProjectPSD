import { useCallback, useEffect, useMemo, useState } from 'react'
import { BarChart3, Download, Home, Info, Layers, MessageCircle, ScatterChart, School, Table2 } from 'lucide-react'
import { ProvinceSearch } from './components/common.jsx'
import Beranda from './components/Beranda.jsx'
import PeringkatPage from './components/PeringkatPage.jsx'
import ClusterProfile from './components/ClusterProfile.jsx'
import ScatterCompare from './components/ScatterCompare.jsx'
import DataTable from './components/DataTable.jsx'
import MethodTab from './components/MethodTab.jsx'
import ProvinceDrawer from './components/ProvinceDrawer.jsx'
import ChatPanel from './components/ChatPanel.jsx'
import { unduhCSV } from './util.js'

const HALAMAN = [
  { id: 'beranda', nama: 'Beranda', ikon: Home, sub: 'Kondisi ruang kelas dan guru SD di 38 provinsi' },
  { id: 'peringkat', nama: 'Peringkat Provinsi', ikon: BarChart3, sub: 'Urutan provinsi dari angka terbesar untuk satu indikator' },
  { id: 'kelompok', nama: 'Kelompok Provinsi', ikon: Layers, sub: 'Provinsi dengan kondisi mirip dikelompokkan agar bantuannya tepat' },
  { id: 'bandingkan', nama: 'Bandingkan', ikon: ScatterChart, sub: 'Lihat apakah dua masalah terjadi di provinsi yang sama' },
  { id: 'tabel', nama: 'Tabel Data', ikon: Table2, sub: 'Semua angka per provinsi, bisa diurutkan dan diunduh' },
  { id: 'tentang', nama: 'Tentang Data', ikon: Info, sub: 'Sumber masalah, pengguna, cara kerja, dan peran AI' },
]

export default function App() {
  const [data, setData] = useState(null)
  const [health, setHealth] = useState(null)
  const [err, setErr] = useState(null)
  const [hal, setHal] = useState('beranda')
  const [selected, setSelected] = useState(null)
  const [chatOpen, setChatOpen] = useState(false)
  const [tanyaan, setTanyaan] = useState(null)

  useEffect(() => {
    fetch('/api/data')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(setData)
      .catch((e) => setErr(e.message))
    fetch('/api/health').then((r) => r.json()).then(setHealth).catch(() => setHealth({ ai_aktif: false }))
  }, [])

  const tutup = useCallback(() => setSelected(null), [])
  const tanya = useCallback((q) => {
    setChatOpen(true)
    setTanyaan(q)
  }, [])
  const halaman = HALAMAN.find((h) => h.id === hal)
  const urutNama = useMemo(() => (data ? [...data.provinsi].sort((a, b) => a.nama.localeCompare(b.nama)) : []), [data])

  if (err) {
    return (
      <div className="center-msg">
        <h2>Data tidak dapat dimuat</h2>
        <p>Pastikan backend berjalan di port 8000. Pesan: {err}</p>
      </div>
    )
  }
  if (!data) return <div className="center-msg"><div className="spinner" /> Memuat data...</div>

  const aiAktif = Boolean(health?.ai_aktif)
  const fitur = [...data.fitur_model, ...data.fitur_pendukung]
  const unduh = () =>
    unduhCSV(
      'kelayakan_sd_per_provinsi.csv',
      data.provinsi.map((p) => ({
        peringkat: p.peringkat, provinsi: p.nama, kelompok: p.cluster, skor_kebutuhan: p.IKI, fokus: p.fokus,
        ...Object.fromEntries(fitur.map((f) => [data.label_fitur[f], p.indikator[f]])),
        rekomendasi: p.rekomendasi.map((r) => r.jenis).join(' | '),
      })),
    )

  return (
    <div className="shell">
      <aside className="side">
        <div className="logo">
          <span className="logo-mark"><School size={20} /></span>
          <span className="logo-text">
            <strong>Peta Kelayakan SD</strong>
            <span>Indonesia, {data.meta.tahun_ajaran}</span>
          </span>
        </div>
        <p className="side-label">Menu</p>
        <nav className="nav">
          {HALAMAN.map(({ id, nama, ikon: Ikon }) => (
            <button key={id} className={hal === id ? 'on' : ''} onClick={() => setHal(id)} title={nama} aria-current={hal === id ? 'page' : undefined}>
              <Ikon size={18} />
              <span>{nama}</span>
            </button>
          ))}
        </nav>
        <div className="side-help">
          <strong>Bingung membaca grafik?</strong>
          <p>Tanyakan ke Asisten Data, jawabannya diambil dari isi dashboard ini.</p>
          <button className="btn white" onClick={() => setChatOpen(true)}>
            <MessageCircle size={16} /> Tanya Asisten
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="page-head">
          <div>
            <h1>{halaman.nama}</h1>
            <p>{halaman.sub}</p>
          </div>
          <div className="page-actions">
            <ProvinceSearch provinsi={urutNama} onSelect={setSelected} />
            <button className="btn" onClick={unduh}><Download size={16} /> Unduh data</button>
          </div>
        </header>

        {hal === 'beranda' && <Beranda data={data} selected={selected} onSelect={setSelected} onNav={setHal} />}
        {hal === 'peringkat' && <PeringkatPage data={data} selected={selected} onSelect={setSelected} />}
        {hal === 'kelompok' && <ClusterProfile data={data} onSelect={setSelected} />}
        {hal === 'bandingkan' && <ScatterCompare data={data} selected={selected} onSelect={setSelected} />}
        {hal === 'tabel' && <DataTable data={data} onSelect={setSelected} />}
        {hal === 'tentang' && <MethodTab data={data} />}

        <footer className="foot">
          Sumber data:{' '}
          <a href={data.meta.url_sumber} target="_blank" rel="noreferrer">Kaggle, Pastika (2024)</a>, dari Portal Data Kemendikbudristek.
          Proyek Sains Data, Teknik Informatika UNIKOM.
        </footer>
      </main>

      <ChatPanel
        layar={{ tab: halaman.nama, provinsi: selected }}
        aiAktif={aiAktif}
        open={chatOpen}
        onOpen={() => setChatOpen(true)}
        onClose={() => setChatOpen(false)}
        pertanyaanMasuk={tanyaan}
        onPertanyaanTerpakai={() => setTanyaan(null)}
      />

      {selected && (
        <ProvinceDrawer data={data} nama={selected} onClose={tutup} aiAktif={aiAktif} onAsk={(q) => { tutup(); tanya(q) }} />
      )}
    </div>
  )
}
