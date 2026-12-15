import { InfoTip } from './common.jsx'
import { fmt } from '../util.js'

function Kpi({ label, value, unit, note, info }) {
  return (
    <div className="kpi">
      <div className="kpi-label">
        {label}
        <InfoTip text={info} />
      </div>
      <div className="kpi-value">
        {value}
        <span className="kpi-unit">{unit}</span>
      </div>
      <div className="kpi-note">{note}</div>
    </div>
  )
}

export default function KpiRow({ data }) {
  const n = data.nasional
  const t = data.total_nasional
  const prov = data.provinsi
  const minBy = (f) => prov.reduce((a, b) => (b.indikator[f] < a.indikator[f] ? b : a))
  const maxBy = (f) => prov.reduce((a, b) => (b.indikator[f] > a.indikator[f] ? b : a))
  const rkMin = minBy('P_RK_Baik')
  const rbMax = maxBy('P_RK_RusakBerat')
  const s1Min = minBy('P_Guru_S1')
  const sgMax = maxBy('Rasio_Siswa_Guru')

  return (
    <div className="kpi-row">
      <Kpi
        label="Ruang kelas kondisi baik"
        value={fmt(n.P_RK_Baik, 2)}
        unit="%"
        note={`dari ${fmt(t.rk_total, 0)} ruang kelas`}
        info={`Sisanya rusak ringan, sedang, atau berat. Terendah di ${rkMin.nama} (${fmt(rkMin.indikator.P_RK_Baik)}%).`}
      />
      <Kpi
        label="Ruang kelas rusak berat"
        value={fmt(n.P_RK_RusakBerat, 2)}
        unit="%"
        note={`${fmt(t.rk_rusak_berat, 0)} ruang tidak layak pakai`}
        info={`Ruang kelas rusak berat tidak aman dipakai belajar. Tertinggi di ${rbMax.nama} (${fmt(rbMax.indikator.P_RK_RusakBerat)}%).`}
      />
      <Kpi
        label="Guru minimal S1"
        value={fmt(n.P_Guru_S1, 2)}
        unit="%"
        note={`${fmt(t.guru_kurang_s1, 0)} guru belum S1`}
        info={`UU 14/2005 mewajibkan guru berpendidikan minimal S1 atau D4. Terendah di ${s1Min.nama} (${fmt(s1Min.indikator.P_Guru_S1)}%).`}
      />
      <Kpi
        label="Siswa per guru"
        value={fmt(n.Rasio_Siswa_Guru, 1)}
        unit=" siswa"
        note={`batas wajar ${data.meta.batas_siswa_guru} siswa`}
        info={`Rata rata jumlah siswa yang ditangani satu guru. Acuan PP 74/2008 adalah 20. Tertinggi di ${sgMax.nama} (${fmt(sgMax.indikator.Rasio_Siswa_Guru)} siswa).`}
      />
    </div>
  )
}
