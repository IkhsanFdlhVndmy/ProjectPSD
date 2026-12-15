import { CartesianGrid, Line, LineChart, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card } from './common.jsx'
import { GRID, INK2, fmt } from '../util.js'

const TAHAP = [
  {
    n: 1, nama: 'Acquire', judul: 'Memperoleh data',
    isi: 'Dataset Pendidikan SD Indonesia 2023/2024 dari Kaggle (Pastika, 2024), bersumber dari Portal Data Kemendikbudristek. 39 baris, 14 kolom.',
    keluaran: 'data/raw/kelayakan-pendidikan-indonesia.csv',
  },
  {
    n: 2, nama: 'Parse', judul: 'Mengurai struktur',
    isi: 'Menghapus kolom kosong di akhir file, mengganti nama kolom bersimbol menjadi nama pendek, dan memastikan semua kolom angka bertipe integer.',
    keluaran: '01_parsed.csv',
  },
  {
    n: 3, nama: 'Filter', judul: 'Menyaring data',
    isi: 'Cek nilai kosong, duplikat, dan negatif. Membuang baris Luar Negeri (unit analisis 38 provinsi) dan kolom tenaga kependidikan. Cek konsistensi ruang kelas terhadap rombel.',
    keluaran: '02_clean.csv',
  },
  {
    n: 4, nama: 'Mine', judul: 'Menggali pola',
    isi: 'Statistik deskriptif, 7 fitur rasio, outlier IQR (tidak dihapus), korelasi, Z-score, K-Means k = 2 sampai 6, uji RobustScaler, profil dan label cluster, validasi, serta rekomendasi berbasis aturan.',
    keluaran: '03_features.csv, 04_evaluasi_k.csv, 05_hasil_cluster.csv',
  },
  {
    n: 5, nama: 'Represent', judul: 'Memilih bentuk visual',
    isi: 'Setiap pertanyaan pengguna dipetakan ke satu bentuk grafik: KPI untuk besaran nasional, peta untuk lokasi, batang untuk peringkat, radar dan heatmap untuk profil, scatter untuk hubungan, tabel untuk nilai pasti.',
    keluaran: 'Rancangan komponen dashboard',
  },
  {
    n: 6, nama: 'Refine', judul: 'Memperhalus visual',
    isi: 'Data diurutkan dari yang terburuk, warna mengikuti makna (merah, kuning, biru) dan diuji aman untuk buta warna, garis rata-rata nasional, label selektif, serta grid yang samar.',
    keluaran: 'reports/figures/*.png',
  },
  {
    n: 7, nama: 'Interact', judul: 'Menyiapkan interaksi',
    isi: 'Dashboard web dengan filter cluster, pilihan indikator, klik provinsi, tooltip, unduh CSV, rekomendasi AI, dan chatbot RAG yang hanya menjawab dari data dashboard.',
    keluaran: 'dashboard_data.json, dashboard ini',
  },
]

const GAMBAR = [
  ['4_3_sebaran_boxplot', 'Tahap 4. Sebaran dan outlier'],
  ['4_4_heatmap_korelasi', 'Tahap 4. Korelasi antar fitur'],
  ['4_5_evaluasi_k', 'Tahap 4. Evaluasi jumlah cluster'],
  ['4_6_heatmap_profil_cluster', 'Tahap 4. Profil cluster'],
  ['4_7_validasi_pendukung', 'Tahap 4. Validasi indikator pendukung'],
  ['5_represent_dasar', 'Tahap 5. Representasi dasar'],
  ['6_refine_peringkat_rk_baik', 'Tahap 6. Hasil refine peringkat'],
  ['6_refine_scatter_guru', 'Tahap 6. Hasil refine scatter'],
  ['6_refine_peta_cluster', 'Tahap 6. Hasil refine peta'],
]

function MiniLine({ data, dataKey, judul, catatan, d = 3 }) {
  const pilih = data.find((e) => e.k === 3)
  return (
    <div className="mini-chart">
      <h4 className="mini-title">{judul}</h4>
      <p className="hint">{catatan}</p>
      <div style={{ height: 170 }}>
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 10, right: 16, left: -8, bottom: 0 }}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis dataKey="k" tick={{ fill: INK2, fontSize: 11 }} tickFormatter={(k) => `k=${k}`} />
            <YAxis tick={{ fill: INK2, fontSize: 11 }} tickFormatter={(v) => fmt(v, d === 3 ? 2 : 0)} domain={['auto', 'auto']} />
            <Tooltip formatter={(v) => fmt(v, d)} labelFormatter={(k) => `k = ${k}`} />
            <Line dataKey={dataKey} stroke="#257de0" strokeWidth={2} dot={{ r: 4, fill: '#257de0', stroke: '#fff', strokeWidth: 2 }} />
            <ReferenceDot x={3} y={pilih[dataKey]} r={7} fill="#d93a3b" stroke="#fff" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export default function MethodTab({ data }) {
  const ev = data.evaluasi_k
  return (
    <div className="stack">
      <div className="grid-3">
        <section className="card about">
          <span className="eyebrow">Sumber masalah</span>
          <h3>Hanya {fmt(data.nasional.P_RK_Baik, 0)} dari 100 ruang kelas SD dalam kondisi baik</h3>
          <p>
            {fmt(data.total_nasional.rk_rusak_berat, 0)} ruang kelas rusak berat dan {fmt(data.total_nasional.guru_kurang_s1, 0)} guru belum S1.
            Anggaran perbaikan terbatas, jadi harus jelas provinsi mana yang didahulukan dan bantuan apa yang tepat.
          </p>
        </section>
        <section className="card about">
          <span className="eyebrow">Untuk siapa</span>
          <h3>Tim perencana revitalisasi sekolah</h3>
          <p>
            Utamanya perencana di Direktorat Sekolah Dasar Kemendikdasmen. Dinas pendidikan provinsi juga bisa memakainya untuk melihat posisi daerahnya dibanding nasional.
          </p>
        </section>
        <section className="card about">
          <span className="eyebrow">Manfaat</span>
          <h3>Dari data mentah ke daftar tindakan</h3>
          <p>
            Dashboard ini menjawab tiga hal: seberapa parah kondisinya, provinsi mana yang paling mendesak, dan jenis bantuan apa yang dibutuhkan tiap provinsi.
          </p>
        </section>
      </div>

      <Card title="Peran AI di dashboard ini" sub="AI membantu membaca hasil, bukan membentuk kelompok atau menghitung angka">
        <div className="grid-3 ai-roles">
          <div><h4>Menjelaskan</h4><p>Asisten Data menjawab pertanyaan tentang isi dashboard. Jawaban hanya diambil dari data dashboard (RAG), dan sumbernya ditampilkan.</p></div>
          <div><h4>Merangkum rekomendasi</h4><p>Di detail provinsi, AI (Groq, GPT-OSS 120B) menyusun ringkasan kebijakan dari angka rekomendasi yang sudah dihitung.</p></div>
          <div><h4>Menolak di luar topik</h4><p>Pertanyaan yang tidak ada hubungannya dengan dashboard ditolak dengan sopan agar AI tidak mengarang.</p></div>
        </div>
      </Card>

      <Card title="Alur sains data: 7 tahap visualisasi data (Ben Fry)"
        sub="Seluruh tahap dijalankan di notebooks/PSD_7_Tahap_Visualisasi_Data.ipynb. Dashboard ini adalah keluaran tahap 7.">
        <ol className="stages">
          {TAHAP.map((t) => (
            <li key={t.n} className="stage">
              <div className="stage-num">{t.n}</div>
              <div>
                <div className="stage-name">{t.nama} <span className="muted">{t.judul}</span></div>
                <p>{t.isi}</p>
                <code>{t.keluaran}</code>
              </div>
            </li>
          ))}
        </ol>
      </Card>

      <Card title="Evaluasi jumlah cluster (tahap 4)"
        sub="Titik merah adalah k = 3 yang dipilih. k = 2 hanya memisahkan 3 provinsi Papua sehingga terlalu kasar untuk menentukan prioritas.">
        <div className="grid-3">
          <MiniLine data={ev} dataKey="inertia" judul="Elbow (inertia)" catatan="Penurunan melandai setelah k = 3" d={1} />
          <MiniLine data={ev} dataKey="silhouette" judul="Silhouette Score" catatan="Makin tinggi makin baik" />
          <MiniLine data={ev} dataKey="dbi" judul="Davies-Bouldin Index" catatan="Makin kecil makin baik" />
        </div>
        <table className="data-table compact">
          <thead>
            <tr><th>k</th><th className="num">Inertia</th><th className="num">Silhouette</th><th className="num">DBI</th><th>Ukuran cluster</th></tr>
          </thead>
          <tbody>
            {ev.map((e) => (
              <tr key={e.k} className={e.k === 3 ? 'hl' : ''}>
                <td>{e.k}{e.k === 3 && ' (dipilih)'}</td>
                <td className="num">{fmt(e.inertia, 2)}</td>
                <td className="num">{fmt(e.silhouette, 3)}</td>
                <td className="num">{fmt(e.dbi, 3)}</td>
                <td>{e.ukuran_cluster}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="hint">
          Uji ketahanan dengan RobustScaler menghasilkan Adjusted Rand Index {fmt(data.uji_ketahanan_ari, 2)}. Cluster Prioritas Tinggi tetap sama,
          sedangkan batas Perlu Perhatian dan Relatif Layak sensitif. Karena itu dashboard juga menampilkan IKI dan rekomendasi per provinsi.
        </p>
      </Card>

      <Card title="Galeri grafik dari notebook" sub="Grafik statis untuk laporan, disimpan di reports/figures.">
        <div className="gallery">
          {GAMBAR.map(([f, j]) => (
            <a key={f} href={`/figures/${f}.png`} target="_blank" rel="noreferrer" className="gallery-item">
              <img src={`/figures/${f}.png`} alt={j} loading="lazy" />
              <span>{j}</span>
            </a>
          ))}
        </div>
      </Card>
    </div>
  )
}
