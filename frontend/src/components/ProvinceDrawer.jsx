import { useEffect, useState } from 'react'
import { Backpack, GraduationCap, MessageCircle, School, Sparkles, X } from 'lucide-react'
import { ClusterChip, MiniMarkdown } from './common.jsx'
import { SATUAN, WARNA, WARNA_LEMBUT, fmt, fmtFitur, lebihBuruk } from '../util.js'

const IKON = { 'Ruang kelas': School, Guru: GraduationCap, Siswa: Backpack }

export default function ProvinceDrawer({ data, nama, onClose, aiAktif, onAsk }) {
  const p = data.provinsi.find((x) => x.nama === nama)
  const [narasi, setNarasi] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    setNarasi(null)
    setError(null)
  }, [nama])

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])

  if (!p) return null
  const fitur = [...data.fitur_model, ...data.fitur_pendukung]

  async function buatNarasi() {
    setLoading(true)
    setError(null)
    try {
      const r = await fetch('/api/rekomendasi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provinsi: p.nama }),
      })
      const j = await r.json()
      if (j.error) setError(j.error)
      else if (!j.ai) setError('AI belum aktif. Isi GROQ_API_KEY di file .env lalu jalankan ulang backend.')
      else setNarasi(j.narasi)
    } catch {
      setError('Backend tidak dapat dihubungi.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label={`Detail ${p.nama}`}>
        <header className="drawer-head">
          <div>
            <h2>{p.nama}</h2>
            <div className="drawer-tags">
              <ClusterChip label={p.cluster} size="sm" />
              <span className="muted">Peringkat {p.peringkat} dari 38</span>
            </div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Tutup"><X size={18} /></button>
        </header>

        <div className="drawer-body">
          <div className="focus-box" style={{ background: WARNA_LEMBUT[p.cluster] }}>
            <span>Yang paling perlu dibenahi</span>
            <strong>{p.fokus}</strong>
            <em style={{ color: WARNA[p.cluster] }}>Skor kebutuhan {fmt(p.IKI)} dari 100</em>
          </div>

          <h4>Dibanding rata-rata nasional</h4>
          <div className="ind-list">
            {fitur.map((f) => {
              const v = p.indikator[f]
              const buruk = lebihBuruk(data, f, v)
              return (
                <div key={f} className="ind-row">
                  <span className="ind-label">{data.label_fitur[f]}</span>
                  <span className={`ind-val ${buruk ? 'bad' : 'good'}`}>{fmtFitur(f, v)}{SATUAN[f]}</span>
                  <span className="ind-nas">nasional {fmtFitur(f, data.nasional[f])}{SATUAN[f]}</span>
                </div>
              )
            })}
          </div>
          <p className="hint">Merah berarti lebih buruk dari rata-rata nasional.</p>

          <h4>Rekomendasi</h4>
          {p.rekomendasi.length === 0 && <p className="empty">Semua indikator sesuai standar. Cukup pemeliharaan rutin.</p>}
          <div className="rec-list">
            {p.rekomendasi.map((r) => {
              const Ikon = IKON[r.aspek] || School
              return (
                <div key={r.jenis} className="rec">
                  <span className="rec-icon" aria-hidden><Ikon size={18} /></span>
                  <div>
                    <div className="rec-title">{r.jenis}</div>
                    <div className="rec-why">{r.alasan}</div>
                  </div>
                  <div className="rec-need">
                    <strong>{fmt(r.kebutuhan, 0)}</strong>
                    <span>{r.satuan}</span>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="ai-box">
            {narasi && <MiniMarkdown text={narasi} />}
            {loading && <p className="hint">Menyusun ringkasan...</p>}
            {error && <p className="error">{error}</p>}
            <div className="ai-actions">
              <button className="btn primary" onClick={buatNarasi} disabled={loading || !aiAktif || Boolean(narasi)}
                title={aiAktif ? 'AI merangkum rekomendasi di atas menjadi ringkasan kebijakan' : 'AI belum aktif'}>
                <Sparkles size={16} /> {narasi ? 'Ringkasan sudah dibuat' : 'Buat ringkasan AI'}
              </button>
              <button className="btn" onClick={() => onAsk(`Jelaskan kondisi ${p.nama} dan apa yang perlu didahulukan`)}>
                <MessageCircle size={16} /> Tanya Asisten
              </button>
            </div>
            {!aiAktif && <p className="hint">Ringkasan AI aktif setelah GROQ_API_KEY diisi di file .env.</p>}
          </div>

          <details className="abs">
            <summary>Data lengkap provinsi</summary>
            <div className="abs-grid">
              {[
                ['Sekolah', p.absolut.sekolah],
                ['Siswa', p.absolut.siswa],
                ['Guru', p.absolut.guru_total],
                ['Guru belum S1', p.absolut.guru_kurang_s1],
                ['Rombel', p.absolut.rombel],
                ['Ruang kelas', p.absolut.rk_total],
                ['Rusak berat', p.absolut.rk_rusak_berat],
                ['Putus sekolah', p.absolut.putus_sekolah],
              ].map(([l, v]) => (
                <div key={l}>
                  <span>{l}</span>
                  <strong>{fmt(v, 0)}</strong>
                </div>
              ))}
            </div>
          </details>
        </div>
      </aside>
    </>
  )
}
