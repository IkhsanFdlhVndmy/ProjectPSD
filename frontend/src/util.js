// Warna bermakna per label cluster (divalidasi aman untuk buta warna, selalu disertai label teks)
export const WARNA = {
  'Prioritas Tinggi': '#d93a3b',
  'Perlu Perhatian': '#e8a200',
  'Relatif Layak': '#257de0',
}
export const WARNA_LEMBUT = {
  'Prioritas Tinggi': '#fdecec',
  'Perlu Perhatian': '#fdf4dc',
  'Relatif Layak': '#e6f0fc',
}
export const URUTAN_CLUSTER = ['Prioritas Tinggi', 'Perlu Perhatian', 'Relatif Layak']
export const INK = '#0f172a'
export const INK2 = '#5b6472'
export const GRID = '#eef0f3'

// Arti tiap kelompok dalam bahasa sehari hari (sesuai heatmap profil cluster)
export const MAKNA = {
  'Prioritas Tinggi': {
    masalah: 'Kekurangan guru berkualifikasi dan ruang kelas',
    aksi: 'Tambah dan latih guru, bangun ruang kelas baru',
  },
  'Perlu Perhatian': {
    masalah: 'Banyak ruang kelas rusak',
    aksi: 'Rehabilitasi dan revitalisasi ruang kelas',
  },
  'Relatif Layak': {
    masalah: 'Ruang kelas paling baik, tetapi kelas padat',
    aksi: 'Tambah guru di wilayah padat penduduk',
  },
}

// Nama pendek indikator untuk tombol pilihan
export const PENDEK = {
  P_RK_Baik: 'Ruang kelas baik',
  P_RK_RusakBerat: 'Rusak berat',
  Rasio_RK_Rombel: 'Ruang per rombel',
  P_Guru_S1: 'Guru S1',
  Rasio_Siswa_Guru: 'Siswa per guru',
  APS_1000: 'Putus sekolah',
  AM_1000: 'Mengulang',
}

const fmtCache = {}
export function fmt(x, d = 1) {
  if (x === null || x === undefined || Number.isNaN(x)) return '-'
  if (!fmtCache[d]) fmtCache[d] = new Intl.NumberFormat('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d })
  return fmtCache[d].format(x)
}

export function desimal(f) {
  return f === 'Rasio_RK_Rombel' || f === 'APS_1000' || f === 'AM_1000' ? 2 : 1
}

export function fmtFitur(f, v) {
  return fmt(v, desimal(f))
}

export const SATUAN = {
  P_RK_Baik: '%',
  P_RK_RusakBerat: '%',
  Rasio_RK_Rombel: '',
  P_Guru_S1: '%',
  Rasio_Siswa_Guru: '',
  APS_1000: '',
  AM_1000: '',
}

// Arah: 1 makin tinggi makin baik, -1 makin tinggi makin buruk
export function arah(data, f) {
  return data.arah_fitur[f] ?? -1
}

// Skor 0 sampai 100 (makin tinggi makin baik) untuk radar chart
export function skorNormal(data, f, v) {
  const nilai = data.provinsi.map((p) => p.indikator[f])
  const min = Math.min(...nilai)
  const max = Math.max(...nilai)
  const s = ((v - min) / (max - min)) * 100
  return arah(data, f) === 1 ? s : 100 - s
}

export function lebihBuruk(data, f, v) {
  return (v - data.nasional[f]) * arah(data, f) < 0
}

export function unduhCSV(nama, baris) {
  const kolom = Object.keys(baris[0])
  const esc = (v) => {
    const s = String(v ?? '')
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const isi = [kolom.join(','), ...baris.map((b) => kolom.map((k) => esc(b[k])).join(','))].join('\n')
  const blob = new Blob(['﻿' + isi], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nama
  a.click()
  URL.revokeObjectURL(url)
}
