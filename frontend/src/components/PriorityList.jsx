import { ChevronRight } from 'lucide-react'
import { WARNA, fmt } from '../util.js'

export default function PriorityList({ provinsi, selected, onSelect, jumlah = 8 }) {
  const daftar = [...provinsi].sort((a, b) => a.peringkat - b.peringkat).slice(0, jumlah)
  return (
    <ol className="prio-list">
      {daftar.map((p) => (
        <li key={p.nama}>
          <button className={`prio-item ${selected === p.nama ? 'on' : ''}`} onClick={() => onSelect(p.nama)}
            title={`${p.cluster}, fokus ${p.fokus.toLowerCase()}`}>
            <span className="prio-rank">{p.peringkat}</span>
            <span className="prio-body">
              <span className="prio-top">
                <span className="prio-name">{p.nama}</span>
                <span className="prio-iki">{fmt(p.IKI)}</span>
              </span>
              <span className="prio-bar">
                <span style={{ width: `${Math.max(p.IKI, 2)}%`, background: WARNA[p.cluster] }} />
              </span>
            </span>
            <ChevronRight size={16} className="muted" />
          </button>
        </li>
      ))}
    </ol>
  )
}
