import { useMemo, useState } from 'react'
import { Card, ClusterChip, ClusterFilter } from './common.jsx'
import { PENDEK, fmt, fmtFitur, lebihBuruk } from '../util.js'

export default function DataTable({ data, onSelect }) {
  const [filter, setFilter] = useState('Semua')
  const provinsi = data.provinsi.filter((p) => filter === 'Semua' || p.cluster === filter)
  const fitur = [...data.fitur_model, ...data.fitur_pendukung]
  const [cari, setCari] = useState('')
  const [urut, setUrut] = useState({ k: 'peringkat', asc: true })

  const baris = useMemo(() => {
    const q = cari.trim().toLowerCase()
    const nilai = (p, k) => (k in p.indikator ? p.indikator[k] : p[k])
    return provinsi
      .filter((p) => !q || p.nama.toLowerCase().includes(q))
      .sort((a, b) => {
        const va = nilai(a, urut.k)
        const vb = nilai(b, urut.k)
        const c = typeof va === 'string' ? va.localeCompare(vb) : va - vb
        return urut.asc ? c : -c
      })
  }, [provinsi, cari, urut])

  const klik = (k) => setUrut((u) => ({ k, asc: u.k === k ? !u.asc : true }))
  const panah = (k) => (urut.k === k ? (urut.asc ? ' ▲' : ' ▼') : '')

  return (
    <Card
      title={`${baris.length} provinsi`}
      sub="Klik judul kolom untuk mengurutkan, klik baris untuk rekomendasi"
      info="Angka merah berarti lebih buruk dari rata-rata nasional. Skor kebutuhan 0 sampai 100, makin tinggi makin mendesak."
      actions={
        <div className="table-tools">
          <ClusterFilter value={filter} onChange={setFilter} />
          <input className="input" placeholder="Saring nama..." value={cari} onChange={(e) => setCari(e.target.value)} />
        </div>
      }
    >
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th onClick={() => klik('peringkat')}>#{panah('peringkat')}</th>
              <th onClick={() => klik('nama')}>Provinsi{panah('nama')}</th>
              <th onClick={() => klik('cluster')}>Kelompok{panah('cluster')}</th>
              <th onClick={() => klik('IKI')} className="num">Skor kebutuhan{panah('IKI')}</th>
              {fitur.map((f) => (
                <th key={f} onClick={() => klik(f)} className="num" title={data.label_fitur[f]}>{PENDEK[f]}{panah(f)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {baris.map((p) => (
              <tr key={p.nama} onClick={() => onSelect(p.nama)} className="clickable">
                <td>{p.peringkat}</td>
                <td><strong>{p.nama}</strong></td>
                <td><ClusterChip label={p.cluster} size="sm" /></td>
                <td className="num">{fmt(p.IKI)}</td>
                {fitur.map((f) => (
                  <td key={f} className={`num ${lebihBuruk(data, f, p.indikator[f]) ? 'bad' : ''}`}>
                    {fmtFitur(f, p.indikator[f])}
                  </td>
                ))}
              </tr>
            ))}
            <tr className="nas-row">
              <td />
              <td><strong>Rata-rata nasional</strong></td>
              <td />
              <td />
              {fitur.map((f) => <td key={f} className="num">{fmtFitur(f, data.nasional[f])}</td>)}
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
  )
}
