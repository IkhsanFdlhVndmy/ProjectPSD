import { useEffect, useRef, useState } from 'react'
import { ArrowUp, MessageCircle, X } from 'lucide-react'
import { MiniMarkdown } from './common.jsx'

// Pertanyaan saran ditulis dari sudut pandang pengguna awam, bukan proses sains data
const SARAN_UMUM = [
  'Apa isi dashboard ini?',
  'Apa manfaat dashboard ini untuk saya?',
  'Provinsi mana yang perlu didahulukan?',
  'Bagaimana cara membaca peta?',
]
const SARAN_HALAMAN = {
  'Peringkat Provinsi': ['Bagaimana cara membaca grafik peringkat?', 'Provinsi mana yang ruang kelasnya paling buruk?'],
  'Kelompok Provinsi': ['Apa bedanya ketiga kelompok?', 'Kenapa Papua masuk Prioritas Tinggi?'],
  Bandingkan: ['Apa arti area merah di grafik?', 'Provinsi mana yang butuh bantuan ganda?'],
  'Tabel Data': ['Apa arti skor kebutuhan?', 'Apa itu rombel?'],
  'Tentang Data': ['Dari mana data ini berasal?', 'Apa peran AI di dashboard ini?'],
}

const SALAM =
  'Halo. Saya bisa membantu membaca dashboard ini, misalnya provinsi mana yang perlu didahulukan dan kenapa. Coba pilih salah satu pertanyaan di bawah.'

export default function ChatPanel({ layar, aiAktif, open, onOpen, onClose, pertanyaanMasuk, onPertanyaanTerpakai }) {
  const [pesan, setPesan] = useState([{ role: 'assistant', content: SALAM }])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const akhir = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    akhir.current?.scrollIntoView({ behavior: 'smooth' })
  }, [pesan, loading, open])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  useEffect(() => {
    if (pertanyaanMasuk) {
      kirim(pertanyaanMasuk)
      onPertanyaanTerpakai()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pertanyaanMasuk])

  async function kirim(teks) {
    const q = (teks ?? input).trim()
    if (!q || loading) return
    setInput('')
    const riwayat = pesan.filter((m) => !m.error).slice(1).map(({ role, content }) => ({ role, content }))
    setPesan((p) => [...p, { role: 'user', content: q }])
    setLoading(true)
    try {
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: q, history: riwayat, layar }),
      })
      const j = await r.json()
      if (!r.ok) throw new Error(j.detail || 'Permintaan gagal')
      setPesan((p) => [...p, { role: 'assistant', content: j.answer, sources: j.sources }])
    } catch (e) {
      setPesan((p) => [...p, { role: 'assistant', content: `Terjadi kesalahan. ${e.message}`, error: true }])
    } finally {
      setLoading(false)
    }
  }

  if (!open) {
    return (
      <button className="chat-fab" onClick={onOpen} aria-label="Buka Asisten Data">
        <MessageCircle size={18} /> Tanya Asisten Data
      </button>
    )
  }

  const baru = pesan.length === 1
  const saran = baru ? SARAN_UMUM : [...(SARAN_HALAMAN[layar.tab] || []), ...SARAN_UMUM.slice(2)].slice(0, 3)

  return (
    <aside className="chat" aria-label="Asisten Data">
      <header className="chat-head">
        <span className="chat-avatar"><MessageCircle size={18} /></span>
        <div className="chat-title">
          <strong>Asisten Data</strong>
          <span>
            <i className={`status-dot ${aiAktif ? 'on' : ''}`} />
            {aiAktif ? 'Menjawab dari isi dashboard ini saja' : 'Mode tanpa AI, menampilkan data terkait'}
          </span>
        </div>
        <button className="icon-btn dark" onClick={onClose} aria-label="Tutup"><X size={18} /></button>
      </header>
      <div className="chat-body">
        {pesan.map((m, i) => (
          <div key={i} className={`msg msg-${m.role} ${m.error ? 'msg-error' : ''}`}>
            <MiniMarkdown text={m.content} />
            {m.sources?.length > 0 && (
              <details className="sources">
                <summary>Diambil dari {m.sources.length} bagian dashboard</summary>
                <ul>{m.sources.map((s) => <li key={s}>{s}</li>)}</ul>
              </details>
            )}
          </div>
        ))}
        {loading && <div className="msg msg-assistant typing"><span /><span /><span /></div>}
        {!loading && (
          <div className={`chat-suggest ${baru ? 'big' : ''}`}>
            {baru && <span className="eyebrow">Coba tanyakan</span>}
            {saran.map((s) => (
              <button key={s} className="suggest" onClick={() => kirim(s)}>{s}</button>
            ))}
          </div>
        )}
        <div ref={akhir} />
      </div>
      <form className="chat-input" onSubmit={(e) => { e.preventDefault(); kirim() }}>
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Tulis pertanyaan..."
          maxLength={1000}
          aria-label="Pertanyaan"
        />
        <button className="send" disabled={loading || !input.trim()} aria-label="Kirim"><ArrowUp size={18} /></button>
      </form>
    </aside>
  )
}
