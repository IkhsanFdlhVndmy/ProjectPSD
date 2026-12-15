"""Basis pengetahuan chatbot (RAG).

Semua pengetahuan berasal dari data/processed/dashboard_data.json, yaitu keluaran
notebook 7 tahap visualisasi data. Data dipecah menjadi potongan teks pendek,
lalu dicari dengan TF-IDF untuk setiap pertanyaan.
"""
from __future__ import annotations

import json
import re
from dataclasses import dataclass
from pathlib import Path

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "data" / "processed" / "dashboard_data.json"


def angka(x: float, desimal: int = 1) -> str:
    """Format angka gaya Indonesia: titik untuk ribuan, koma untuk desimal."""
    teks = f"{x:,.{desimal}f}"
    return teks.replace(",", "_").replace(".", ",").replace("_", ".")


@dataclass
class Potongan:
    id: str
    judul: str
    teks: str
    provinsi: str | None = None


def load_data() -> dict:
    if not DATA_PATH.exists():
        raise FileNotFoundError(
            f"{DATA_PATH} belum ada. Jalankan dulu notebook atau python pipeline/run_pipeline.py"
        )
    with open(DATA_PATH, encoding="utf-8") as fh:
        return json.load(fh)


def _nilai(f: str, v: float) -> str:
    if f == "Rasio_RK_Rombel":
        return angka(v, 2)
    if f in ("APS_1000", "AM_1000"):
        return angka(v, 2)
    return angka(v, 1)


PENJELASAN_GRAFIK = {
    "angka utama": "Empat kartu angka di bagian atas halaman Beranda menunjukkan kondisi nasional: persentase ruang kelas kondisi baik, persentase ruang kelas rusak berat, persentase guru minimal S1, dan jumlah siswa per guru. Ikon tanda tanya di setiap kartu berisi penjelasan dan provinsi dengan kondisi terburuk.",
    "peta": "Peta di halaman Beranda menampilkan satu titik di ibu kota setiap provinsi. Warna titik adalah kelompok provinsi: merah Prioritas Tinggi, kuning Perlu Perhatian, biru Relatif Layak. Makin besar titik, makin tinggi skor kebutuhan bantuannya atau makin mendesak. Arahkan kursor ke titik untuk melihat nama provinsi, lalu klik untuk melihat rekomendasinya.",
    "daftar perlu didahulukan": "Daftar Perlu didahulukan di halaman Beranda mengurutkan provinsi dari skor kebutuhan bantuan tertinggi. Panjang batang menunjukkan skor 0 sampai 100 dan warnanya mengikuti kelompok provinsi. Klik nama provinsi untuk membuka detail dan rekomendasi.",
    "grafik peringkat": "Halaman Peringkat Provinsi berisi diagram batang yang mengurutkan 38 provinsi pada satu indikator yang dipilih lewat tombol di atas grafik. Provinsi selalu diurutkan dari angka terbesar ke terkecil, dengan nomor urut di depan nama. Untuk ruang kelas baik, ruang per rombel, dan guru S1 yang terbaik ada di atas. Untuk rusak berat, siswa per guru, putus sekolah, dan mengulang yang terburuk ada di atas. Garis putus-putus adalah rata-rata nasional. Warna batang menunjukkan posisi terhadap nasional: biru tua jauh lebih baik, biru muda lebih baik, abu mendekati nasional, merah muda lebih buruk, merah jauh lebih buruk. Angka di ujung batang adalah nilai provinsi.",
    "kelompok provinsi": "Halaman Kelompok Provinsi menjelaskan tiga kelompok: masalah utamanya, apa yang perlu dilakukan, dan provinsi anggotanya. Di bagian atas ada batang pembagian 38 provinsi: 3 Prioritas Tinggi, 28 Perlu Perhatian, 7 Relatif Layak. Bagian Bagaimana kondisi tiap kelompok berisi satu kotak per indikator. Di tiap kotak ada tiga batang rata-rata kelompok dan garis putus-putus rata-rata nasional, label di kanan atas menjelaskan apakah angka tinggi atau rendah yang lebih baik, dan di bawahnya tertulis kelompok yang terburuk.",
    "grafik bandingkan": "Halaman Bandingkan berisi scatter plot. Setiap titik adalah satu provinsi yang diletakkan berdasarkan dua indikator, misalnya guru S1 dan siswa per guru. Garis putus-putus adalah rata-rata nasional. Area merah berarti provinsi di bawah rata-rata nasional pada kedua indikator sehingga butuh bantuan ganda. Daftarnya ada di kartu Lemah di keduanya.",
    "validasi": "Grafik Apakah pengelompokan ini masuk akal di halaman Kelompok Provinsi membandingkan angka putus sekolah dan mengulang kelas per 1.000 siswa antar kelompok. Kedua angka ini tidak dipakai untuk membentuk kelompok, jadi dipakai sebagai pemeriksa. Hasilnya kelompok Prioritas Tinggi juga paling tinggi angka putus sekolah dan mengulangnya.",
    "evaluasi jumlah kelompok": "Grafik Elbow, Silhouette Score, dan Davies-Bouldin Index (DBI) di halaman Tentang Data dipakai untuk memilih jumlah kelompok. Elbow mencari titik siku inertia, Silhouette makin tinggi makin baik, dan DBI makin kecil makin baik.",
    "tabel data": "Halaman Tabel Data berisi angka pasti semua indikator untuk 38 provinsi. Klik judul kolom untuk mengurutkan, klik baris untuk membuka detail provinsi. Angka merah berarti lebih buruk dari rata-rata nasional. Tombol Unduh data menyimpan semua angka dalam file CSV.",
    "detail provinsi": "Panel detail provinsi muncul setelah pengguna mengklik provinsi di peta, daftar, grafik, tabel, atau kotak Cari provinsi. Isinya bagian yang paling perlu dibenahi, perbandingan setiap indikator dengan rata-rata nasional, daftar rekomendasi beserta perkiraan jumlah kebutuhannya, dan tombol Buat ringkasan AI.",
}


def build_chunks(data: dict) -> list[Potongan]:
    nas = data["nasional"]
    lab = data["label_fitur"]
    tot = data["total_nasional"]
    meta = data["meta"]
    out: list[Potongan] = []

    out.append(Potongan("nasional", "Ringkasan nasional", (
        f"Kondisi nasional SD tahun ajaran {meta['tahun_ajaran']} di {meta['jumlah_provinsi']} provinsi. "
        f"Total {angka(tot['sekolah'], 0)} sekolah, {angka(tot['siswa'], 0)} siswa, {angka(tot['guru_total'], 0)} kepala sekolah dan guru, "
        f"dan {angka(tot['rk_total'], 0)} ruang kelas. Ruang kelas baik {angka(nas['P_RK_Baik'], 2)}%, rusak berat {angka(nas['P_RK_RusakBerat'], 2)}% "
        f"atau {angka(tot['rk_rusak_berat'], 0)} ruang kelas. Guru minimal S1 {angka(nas['P_Guru_S1'], 2)}%, sehingga ada {angka(tot['guru_kurang_s1'], 0)} guru belum S1. "
        f"Rasio {angka(nas['Rasio_Siswa_Guru'], 1)} siswa per guru dan {angka(nas['Rasio_RK_Rombel'], 2)} ruang kelas per rombel. "
        f"Putus sekolah {angka(nas['APS_1000'], 2)} dan mengulang {angka(nas['AM_1000'], 2)} per 1.000 siswa. Sumber data: {meta['sumber']}."
    )))

    out.append(Potongan("masalah", "Sumber masalah dan target pengguna", (
        "Masalah utama yang diangkat adalah ketimpangan sarana prasarana (kondisi ruang kelas) dan SDM (kualifikasi serta kecukupan guru) SD antar provinsi, "
        "padahal Permendikbudristek 22/2023 mewajibkan ruang kelas yang layak dan UU 14/2005 mewajibkan guru berkualifikasi minimal S1. "
        "Anggaran revitalisasi sekolah terbatas, sehingga perlu penentuan provinsi prioritas dan jenis intervensi berbasis data. "
        "Pengguna utama dashboard adalah tim perencana program revitalisasi sekolah di Direktorat Sekolah Dasar Kemendikdasmen. "
        "Pengguna kedua adalah Bappeda dan Dinas Pendidikan provinsi untuk membandingkan posisi daerahnya."
    )))

    ev = data["evaluasi_k"]
    ev_txt = ", ".join(
        f"k={e['k']} silhouette {angka(e['silhouette'], 3)} DBI {angka(e['dbi'], 3)}" for e in ev
    )
    out.append(Potongan("metode", "Metode dan 7 tahap visualisasi data", (
        "Proyek mengikuti 7 tahap visualisasi data Ben Fry, yaitu Acquire (mengambil data Kaggle), Parse (merapikan kolom dan tipe), "
        "Filter (membuang baris Luar Negeri dan kolom tenaga kependidikan, cek kualitas), Mine (fitur rasio, outlier IQR, korelasi, Z-score, K-Means), "
        "Represent (memilih bentuk grafik), Refine (warna bermakna, urutan, garis nasional), dan Interact (dashboard dan chatbot). "
        "Lima fitur model adalah persentase ruang kelas baik, persentase rusak berat, ruang kelas per rombel, persentase guru S1, dan siswa per guru. "
        f"K-Means diuji untuk k=2 sampai 6 dengan hasil {ev_txt}. Dipilih k={meta['k']} karena k=2 hanya memisahkan 3 provinsi Papua, "
        "sedangkan k=3 memiliki Silhouette tertinggi kedua, DBI lebih baik dari k=4 dan k=5, dan sesuai tiga tingkat prioritas. "
        f"Uji ketahanan dengan RobustScaler menghasilkan Adjusted Rand Index {angka(data['uji_ketahanan_ari'], 2)}, artinya cluster Prioritas Tinggi stabil "
        "tetapi batas Perlu Perhatian dan Relatif Layak sensitif. Indeks Kebutuhan Intervensi (IKI) 0 sampai 100 adalah rata-rata z-score lima fitur yang diarahkan, makin tinggi makin mendesak."
    )))

    out.append(Potongan("peran_ai", "Peran AI di dashboard", (
        "AI tidak dipakai untuk membentuk cluster. Cluster dihitung dengan K-Means di notebook. AI (Groq, model open-source GPT-OSS 120B) dipakai untuk dua hal, "
        "yaitu menyusun narasi rekomendasi intervensi dari angka rekomendasi berbasis aturan, dan menjawab pertanyaan pengguna melalui chatbot. "
        "Chatbot memakai Retrieval Augmented Generation, yaitu mencari potongan data dashboard yang paling relevan dengan TF-IDF lalu hanya potongan itu yang dikirim ke model."
    )))

    out.append(Potongan("panduan_isi", "Isi dashboard ini", (
        "Dashboard ini berisi kondisi ruang kelas dan guru sekolah dasar di 38 provinsi Indonesia tahun ajaran "
        f"{meta['tahun_ajaran']}. Ada enam halaman. Beranda berisi empat angka utama nasional, peta kelompok provinsi, daftar provinsi yang perlu didahulukan, dan ringkasan tiga kelompok. "
        "Peringkat Provinsi mengurutkan provinsi pada satu indikator. Kelompok Provinsi menjelaskan masalah dan tindakan untuk tiap kelompok. "
        "Bandingkan menunjukkan provinsi yang punya dua masalah sekaligus. Tabel Data berisi semua angka dan bisa diunduh. "
        "Tentang Data menjelaskan sumber masalah, pengguna, cara kerja, dan peran AI. Klik provinsi mana pun untuk melihat rekomendasinya. "
        f"Sumber data dashboard: {meta['sumber']}."
    )))
    out.append(Potongan("panduan_manfaat", "Manfaat dashboard untuk pengguna", (
        "Manfaat dashboard ini adalah membantu menentukan provinsi mana yang paling perlu dibantu lebih dulu dan jenis bantuan apa yang tepat, karena anggaran perbaikan sekolah terbatas. "
        "Perencana di Kemendikdasmen dapat memakai daftar Perlu didahulukan untuk menyusun prioritas. Dinas pendidikan provinsi dapat mencari provinsinya di kotak Cari provinsi "
        "untuk melihat posisinya dibanding rata-rata nasional, bagian yang paling perlu dibenahi, dan perkiraan kebutuhan seperti jumlah ruang kelas yang harus direhabilitasi atau guru yang perlu ditambah. "
        "Masyarakat umum dapat memahami kondisi sekolah dasar di daerahnya."
    )))
    out.append(Potongan("panduan_cara", "Cara memakai dashboard", (
        "Cara memakai dashboard dalam tiga langkah. Pertama, lihat empat angka utama di Beranda untuk memahami kondisi nasional. "
        "Kedua, temukan provinsi prioritas lewat titik merah besar di peta atau daftar Perlu didahulukan. "
        "Ketiga, klik provinsi untuk melihat rekomendasi tindakan. Untuk melihat provinsi tertentu, ketik namanya di kotak Cari provinsi di kanan atas. "
        "Ikon tanda tanya di setiap grafik berisi penjelasan singkat cara membacanya."
    )))
    out.append(Potongan("panduan_istilah", "Arti istilah di dashboard", (
        "Arti istilah. Rombel atau rombongan belajar adalah satu kelas berisi sekelompok siswa. Ruang kelas per rombel di bawah 1 berarti ada kelas yang tidak punya ruang sendiri. "
        "Skor kebutuhan bantuan (Indeks Kebutuhan Intervensi atau IKI) adalah skor 0 sampai 100 gabungan lima indikator ruang kelas dan guru, makin tinggi makin mendesak. "
        "Kelompok provinsi (cluster) adalah provinsi dengan kondisi mirip yang dikelompokkan otomatis dengan metode K-Means. "
        "Rusak berat berarti ruang kelas tidak aman dipakai belajar. Guru S1 berarti guru berpendidikan minimal sarjana atau D4 sesuai UU 14/2005. "
        f"Siswa per guru adalah rata-rata jumlah siswa per guru, acuannya paling banyak {meta['batas_siswa_guru']} siswa."
    )))

    for nama, teks in PENJELASAN_GRAFIK.items():
        out.append(Potongan(f"grafik_{nama}", f"Cara membaca {nama}", teks))

    for c in data["cluster"]:
        rr = c["rata_rata"]
        ind = ", ".join(f"{lab[f]} {_nilai(f, rr[f])}" for f in data["fitur_model"] + data["fitur_pendukung"])
        out.append(Potongan(f"cluster_{c['label']}", f"Kelompok provinsi {c['label']}", (
            f"Kelompok provinsi (cluster) {c['label']} berisi {c['jumlah_provinsi']} provinsi, yaitu {', '.join(c['anggota'])}. "
            f"Rata-rata indikatornya {ind}. {c['deskripsi']} "
            f"Total ruang kelas rusak berat di cluster ini {angka(c['total_rk_rusak_berat'], 0)} dan guru belum S1 {angka(c['total_guru_kurang_s1'], 0)}."
        )))

    prov = data["provinsi"]
    for f in data["fitur_model"] + data["fitur_pendukung"]:
        baik_tinggi = data["arah_fitur"].get(f, -1) == 1
        urut = sorted(prov, key=lambda p: p["indikator"][f], reverse=not baik_tinggi)
        daftar = ", ".join(f"{i + 1}. {p['nama']} {_nilai(f, p['indikator'][f])}" for i, p in enumerate(urut))
        out.append(Potongan(f"peringkat_{f}", f"Peringkat provinsi menurut {lab[f]}", (
            f"Urutan provinsi menurut {lab[f]} dari kondisi terburuk ke terbaik (rata-rata nasional {_nilai(f, nas[f])}): {daftar}."
        )))

    daftar_baik = ", ".join(f"{p['nama']} skor {angka(p['IKI'], 1)} ({p['cluster']})" for p in sorted(prov, key=lambda p: p["IKI"])[:8])
    daftar_iki = ", ".join(f"{p['peringkat']}. {p['nama']} skor {angka(p['IKI'], 1)} ({p['cluster']})" for p in prov)
    out.append(Potongan("peringkat_IKI", "Peringkat Indeks Kebutuhan Intervensi", (
        "Urutan provinsi yang perlu didahulukan atau paling mendesak dibantu, menurut skor kebutuhan bantuan "
        f"(Indeks Kebutuhan Intervensi, IKI 0 sampai 100). Ini daftar prioritas utama dashboard: {daftar_iki}. "
        f"Sebaliknya, provinsi dengan kondisi ruang kelas dan guru paling baik, paling layak, atau paling aman (skor kebutuhan terendah) adalah: {daftar_baik}."
    )))

    for p in prov:
        ind = ", ".join(f"{lab[f]} {_nilai(f, p['indikator'][f])}" for f in data["fitur_model"] + data["fitur_pendukung"])
        a = p["absolut"]
        rek = " ".join(
            f"({i + 1}) {r['jenis']}, karena {r['alasan']}, perkiraan kebutuhan {angka(r['kebutuhan'], 0)} {r['satuan']}."
            for i, r in enumerate(p["rekomendasi"])
        ) or "Tidak ada indikator yang berada di bawah standar, cukup pemeliharaan."
        out.append(Potongan(f"prov_{p['nama']}", f"Provinsi {p['nama']}", (
            f"Provinsi {p['nama']} (ibu kota {p['ibukota']}) masuk cluster {p['cluster']}, peringkat {p['peringkat']} dari 38 "
            f"dengan skor kebutuhan bantuan {angka(p['IKI'], 1)} dari 100. Fokus masalah: {p['fokus']}. Indikator: {ind}. "
            f"Data absolut: {angka(a['sekolah'], 0)} sekolah, {angka(a['siswa'], 0)} siswa, {angka(a['guru_total'], 0)} guru "
            f"({angka(a['guru_kurang_s1'], 0)} belum S1), {angka(a['rombel'], 0)} rombel, {angka(a['rk_total'], 0)} ruang kelas "
            f"({angka(a['rk_baik'], 0)} baik, {angka(a['rk_rusak_ringan'], 0)} rusak ringan, {angka(a['rk_rusak_sedang'], 0)} rusak sedang, "
            f"{angka(a['rk_rusak_berat'], 0)} rusak berat). Rekomendasi: {rek}"
        ), provinsi=p["nama"]))
    return out


ALIAS_KHUSUS = {
    "D.K.I. Jakarta": ["dki jakarta", "jakarta", "dki"],
    "D.I. Yogyakarta": ["di yogyakarta", "yogyakarta", "jogja", "yogya", "diy"],
    "Kepulauan Bangka Belitung": ["kepulauan bangka belitung", "bangka belitung", "babel"],
    "Kepulauan Riau": ["kepulauan riau", "kepri"],
    "Nusa Tenggara Timur": ["nusa tenggara timur", "ntt"],
    "Nusa Tenggara Barat": ["nusa tenggara barat", "ntb"],
    "Sumatera Utara": ["sumatera utara", "sumut"],
    "Sumatera Barat": ["sumatera barat", "sumbar"],
    "Sumatera Selatan": ["sumatera selatan", "sumsel"],
    "Sulawesi Selatan": ["sulawesi selatan", "sulsel"],
    "Sulawesi Barat": ["sulawesi barat", "sulbar"],
    "Sulawesi Tengah": ["sulawesi tengah", "sulteng"],
    "Sulawesi Tenggara": ["sulawesi tenggara", "sultra"],
    "Sulawesi Utara": ["sulawesi utara", "sulut"],
    "Kalimantan Barat": ["kalimantan barat", "kalbar"],
    "Kalimantan Timur": ["kalimantan timur", "kaltim"],
    "Kalimantan Selatan": ["kalimantan selatan", "kalsel"],
    "Kalimantan Tengah": ["kalimantan tengah", "kalteng"],
    "Kalimantan Utara": ["kalimantan utara", "kaltara"],
    "Maluku Utara": ["maluku utara", "malut"],
    "Jawa Barat": ["jawa barat", "jabar"],
    "Jawa Tengah": ["jawa tengah", "jateng"],
    "Jawa Timur": ["jawa timur", "jatim"],
}


# Kata sehari hari yang dipakai pengguna awam, dipetakan ke istilah dan potongan data dashboard
TAFSIR = {
    0: "kata seperti aman, bagus, atau layak ditafsirkan sebagai kondisi ruang kelas dan guru paling baik, yaitu skor kebutuhan bantuan terendah.",
    1: "kata seperti parah, buruk, atau tertinggal ditafsirkan sebagai skor kebutuhan bantuan tertinggi.",
}

SINONIM = [
    (r"\b(aman|bagus|baik|terbaik|layak|unggul|maju|ideal|nyaman|memadai|lengkap|sejahtera|bagusnya)\b",
     "kondisi paling baik layak skor kebutuhan bantuan terendah relatif layak", ["peringkat_IKI", "cluster_Relatif Layak"]),
    (r"\b(parah|buruk|terburuk|jelek|tertinggal|darurat|kritis|rawan|memprihatinkan|mendesak|miskin|kurang|lemah|terpuruk)\b",
     "kondisi paling buruk perlu didahulukan skor kebutuhan bantuan tertinggi prioritas tinggi", ["peringkat_IKI", "cluster_Prioritas Tinggi"]),
    (r"\b(guru|pengajar|tenaga pengajar|sarjana|kualifikasi)\b",
     "guru minimal s1 siswa per guru", ["peringkat_P_Guru_S1", "peringkat_Rasio_Siswa_Guru"]),
    (r"\b(rusak|bangunan|gedung|ruang|kelas|fasilitas|sarana|prasarana|infrastruktur)\b",
     "ruang kelas kondisi baik rusak berat", ["peringkat_P_RK_RusakBerat", "peringkat_P_RK_Baik"]),
    (r"\b(putus|berhenti|drop|dropout|keluar sekolah)\b", "putus sekolah per 1000 siswa", ["peringkat_APS_1000"]),
    (r"\b(mengulang|tinggal kelas|tidak naik)\b", "mengulang per 1000 siswa", ["peringkat_AM_1000"]),
    (r"\b(padat|penuh|kebanyakan siswa|beban)\b", "siswa per guru ruang kelas per rombel", ["peringkat_Rasio_Siswa_Guru", "peringkat_Rasio_RK_Rombel"]),
]


KATA_PANDUAN = r"\b(isi|manfaat|guna|fungsi|cara|membaca|baca|arti|artinya|maksud|apa itu|istilah|halaman|fitur|bingung|pakai|memakai|menggunakan|saya|sumber|asal|berasal)\b"
KATA_PERINGKAT = r"\b(mana|paling|tertinggi|terendah|terburuk|terbaik|urutan|peringkat|ranking|terbanyak|tersedikit|top|teratas|terbesar|terkecil)\b"


def _normal(t: str) -> str:
    t = re.sub(r"\s+", " ", t.lower().replace(".", "")).strip()
    # Akhiran -nya dilepas agar "kelasnya" cocok dengan "kelas" dan "artinya" dengan "arti"
    return re.sub(r"\b(\w{3,}?)nya\b", r"\1", t)


class KnowledgeBase:
    def __init__(self, data: dict):
        self.data = data
        self.chunks = build_chunks(data)
        self.vectorizer = TfidfVectorizer(preprocessor=_normal, ngram_range=(1, 2), sublinear_tf=True)
        self.matrix = self.vectorizer.fit_transform(
            [f"{c.judul} {c.judul} {c.teks}" for c in self.chunks]
        )
        self.by_id = {c.id: c for c in self.chunks}
        # Alias diurutkan dari yang terpanjang agar "Papua Barat Daya" tidak terbaca sebagai "Papua"
        alias = []
        for p in data["provinsi"]:
            for a in ALIAS_KHUSUS.get(p["nama"], [_normal(p["nama"])]):
                alias.append((a, p["nama"]))
        self.alias = sorted(alias, key=lambda x: len(x[0]), reverse=True)

    def provinsi_disebut(self, teks: str) -> list[str]:
        t = _normal(teks)
        hasil: list[str] = []
        for a, nama in self.alias:
            pola = r"\b" + re.escape(a) + r"\b"
            if re.search(pola, t):
                if nama not in hasil:
                    hasil.append(nama)
                t = re.sub(pola, " ", t)
        return hasil

    def tafsiran(self, pertanyaan: str) -> list[str]:
        q = _normal(pertanyaan)
        hasil = [TAFSIR[i] for i, (pola, _, _) in enumerate(SINONIM) if i in TAFSIR and re.search(pola, q)]
        if re.search(r"\b(aman|keamanan|bahaya|berbahaya)\b", q):
            hasil.append("dashboard tidak mengukur keamanan dari kejahatan atau bencana, sampaikan ini dalam satu kalimat.")
        return hasil

    def cari(self, pertanyaan: str, provinsi_terpilih: str | None = None, k: int = 6) -> list[Potongan]:
        wajib: list[str] = ["nasional"]
        for nama in self.provinsi_disebut(pertanyaan):
            wajib.append(f"prov_{nama}")
        if provinsi_terpilih and f"prov_{provinsi_terpilih}" in self.by_id:
            wajib.append(f"prov_{provinsi_terpilih}")
        q = _normal(pertanyaan)
        disebut = len(wajib) > 1
        perluas = [pertanyaan]
        tambahan: list[str] = []
        for pola, kata, ids in SINONIM:
            if re.search(pola, q):
                perluas.append(kata)
                tambahan.extend(i for i in ids if i in self.by_id)
        skor = cosine_similarity(self.vectorizer.transform([" ".join(perluas)]), self.matrix)[0]
        # Potongan dari kamus kata awam ikut dikirim, maksimal 3 agar konteks tidak terlalu panjang
        wajib.extend(list(dict.fromkeys(tambahan))[:3])
        if not disebut and re.search(KATA_PERINGKAT, q):
            # Pertanyaan perbandingan antar provinsi lebih tepat dijawab dari potongan peringkat
            for i, c in enumerate(self.chunks):
                if c.id.startswith("peringkat_"):
                    skor[i] *= 3.0
                elif c.id.startswith("cluster_"):
                    skor[i] *= 1.5
        if re.search(KATA_PANDUAN, q):
            # Pertanyaan pengguna awam tentang isi dan cara memakai dashboard
            istilah = re.search(r"\b(apa itu|arti|artinya|istilah|maksud)\b", q)
            for i, c in enumerate(self.chunks):
                if c.id == "panduan_istilah" and istilah:
                    skor[i] = skor[i] * 4.0 + 0.3
                elif c.id.startswith("panduan_"):
                    skor[i] = skor[i] * 2.0 + 0.05
                elif c.id.startswith("grafik_"):
                    skor[i] *= 1.5
        else:
            # Pertanyaan tentang data, bukan tentang dashboard: potongan panduan diturunkan
            for i, c in enumerate(self.chunks):
                if c.id.startswith("panduan_"):
                    skor[i] *= 0.3
        urut = skor.argsort()[::-1]
        hasil_id = list(dict.fromkeys(wajib))
        batas = max(k + 1, len(hasil_id) + 2)
        for i in urut:
            if len(hasil_id) >= batas:
                break
            if skor[i] <= 0:
                break
            cid = self.chunks[i].id
            if cid not in hasil_id:
                hasil_id.append(cid)
        return [self.by_id[i] for i in hasil_id]
