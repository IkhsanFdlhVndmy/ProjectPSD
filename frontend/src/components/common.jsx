import { useEffect, useRef, useState } from 'react'
import { HelpCircle, Search } from 'lucide-react'
import { URUTAN_CLUSTER, WARNA, WARNA_LEMBUT } from '../util.js'

export function Card({ title, sub, info, actions, children, className = '' }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <header className="card-head">
          <div className="card-title">
            <h3>
              {title}
              {info && <InfoTip text={info} />}
            </h3>
            {sub && <p className="sub">{sub}</p>}
          </div>
          {actions && <div className="card-actions">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  )
}

// Penjelasan tambahan disembunyikan di ikon tanda tanya agar layar tidak penuh tulisan
export function InfoTip({ text }) {
  return (
    <span className="infotip" tabIndex={0} aria-label={text}>
      <HelpCircle size={15} strokeWidth={2} />
      <span className="infotip-box" role="tooltip">{text}</span>
    </span>
  )
}

export function ClusterChip({ label, size }) {
  return (
    <span className={`chip-cl ${size === 'sm' ? 'chip-cl-sm' : ''}`} style={{ background: WARNA_LEMBUT[label] }}>
      <span className="dot" style={{ background: WARNA[label] }} />
      {label}
    </span>
  )
}

export function Legend() {
  return (
    <div className="legend">
      {URUTAN_CLUSTER.map((k) => <ClusterChip key={k} label={k} size="sm" />)}
    </div>
  )
}

export function Segmented({ options, value, onChange, label }) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          className={value === o.value ? 'on' : ''}
          onClick={() => onChange(o.value)}
        >
          {o.color && <span className="dot" style={{ background: o.color }} />}
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function ClusterFilter({ value, onChange }) {
  return (
    <Segmented
      label="Filter kelompok"
      value={value}
      onChange={onChange}
      options={[{ value: 'Semua', label: 'Semua' }, ...URUTAN_CLUSTER.map((c) => ({ value: c, label: c, color: WARNA[c] }))]}
    />
  )
}

// Kotak pencarian provinsi dengan daftar saran
export function ProvinceSearch({ provinsi, onSelect }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [idx, setIdx] = useState(0)
  const ref = useRef(null)
  const hasil = q.trim()
    ? provinsi.filter((p) => p.nama.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 7)
    : []

  useEffect(() => {
    const luar = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', luar)
    return () => document.removeEventListener('mousedown', luar)
  }, [])

  const pilih = (nama) => {
    onSelect(nama)
    setQ('')
    setOpen(false)
  }

  return (
    <div className="search" ref={ref}>
      <Search size={16} className="search-icon" />
      <input
        value={q}
        placeholder="Cari provinsi Anda..."
        aria-label="Cari provinsi"
        onChange={(e) => { setQ(e.target.value); setOpen(true); setIdx(0) }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') setIdx((i) => Math.min(i + 1, hasil.length - 1))
          if (e.key === 'ArrowUp') setIdx((i) => Math.max(i - 1, 0))
          if (e.key === 'Enter' && hasil[idx]) pilih(hasil[idx].nama)
          if (e.key === 'Escape') setOpen(false)
        }}
      />
      {open && hasil.length > 0 && (
        <ul className="search-list" role="listbox">
          {hasil.map((p, i) => (
            <li key={p.nama}>
              <button className={i === idx ? 'on' : ''} onMouseEnter={() => setIdx(i)} onClick={() => pilih(p.nama)}>
                <span className="dot" style={{ background: WARNA[p.cluster] }} />
                <span>{p.nama}</span>
                <span className="muted">#{p.peringkat}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// Markdown sederhana: **tebal**, daftar bernomor atau berpoin, dan paragraf
function inline(teks, kunci) {
  const bagian = teks.split(/(\*\*[^*]+\*\*)/g)
  return bagian.map((b, i) =>
    b.startsWith('**') && b.endsWith('**') ? <strong key={`${kunci}-${i}`}>{b.slice(2, -2)}</strong> : b,
  )
}

export function MiniMarkdown({ text }) {
  const baris = text.split('\n')
  const out = []
  let daftar = null
  const tutup = () => {
    if (daftar) {
      out.push(daftar.ordered ? <ol key={out.length}>{daftar.items}</ol> : <ul key={out.length}>{daftar.items}</ul>)
      daftar = null
    }
  }
  baris.forEach((b, i) => {
    const t = b.trim()
    const ol = t.match(/^\d+[.)]\s+(.*)/)
    const ul = t.match(/^[*-]\s+(.*)/)
    if (ol || ul) {
      const ordered = Boolean(ol)
      if (!daftar || daftar.ordered !== ordered) {
        tutup()
        daftar = { ordered, items: [] }
      }
      daftar.items.push(<li key={i}>{inline((ol || ul)[1], i)}</li>)
    } else {
      tutup()
      if (t) out.push(<p key={`p${i}`}>{inline(t, i)}</p>)
    }
  })
  tutup()
  return <div className="md">{out}</div>
}
