# Project PSD: Peta Kelayakan SD Indonesia

Proyek Sains Data (PSD), Teknik Informatika UNIKOM 2026.

Analisis dan pengelompokan (K-Means) kelayakan ruang kelas serta kualifikasi dan kecukupan guru SD di 38 provinsi Indonesia (tahun ajaran 2023/2024). Hasilnya disajikan dalam dashboard web interaktif yang dilengkapi rekomendasi tindakan dan Asisten Data (chatbot AI berbasis RAG).

* **Kerangka utama:** 7 tahap visualisasi data Ben Fry (Acquire, Parse, Filter, Mine, Represent, Refine, Interact)
* **Sumber data:** [Kaggle, Pastika (2024)](https://www.kaggle.com/datasets/puanbeningpastika/dataset-pendidikan-sd-indonesia-2023-2024), dari Portal Data Kemendikbudristek
* **Target pengguna utama:** tim perencana program revitalisasi sekolah, Direktorat Sekolah Dasar Kemendikdasmen
* **Desain UI:** [Figma, Project PSD](https://www.figma.com/design/OFR8XnrMbKAau65smOuHey/Project-PSD)

## Daftar isi

1. [Struktur folder](#struktur-folder)
2. [Persiapan (sekali saja)](#persiapan-sekali-saja)
3. [Menjalankan dashboard di lokal](#menjalankan-dashboard-di-lokal)
4. [Tutorial menjalankan notebook untuk presentasi](#tutorial-menjalankan-notebook-untuk-presentasi)
5. [Isi dashboard](#isi-dashboard)
6. [Ringkasan hasil](#ringkasan-hasil)
7. [Peran AI](#peran-ai)
8. [Mengatasi masalah](#mengatasi-masalah)

## Struktur folder

```
data/raw/            data mentah Kaggle dan koordinat ibu kota provinsi
data/processed/      hasil tiap tahap (01_parsed sampai 05_hasil_cluster) dan dashboard_data.json
notebooks/           PSD_7_Tahap_Visualisasi_Data.ipynb, inti sains data
reports/figures/     grafik statis untuk laporan
pipeline/            run_pipeline.py untuk menjalankan ulang notebook secara otomatis
backend/             API FastAPI, basis pengetahuan RAG, koneksi Groq
frontend/            dashboard React (Vite, Recharts, Leaflet)
```

## Persiapan (sekali saja)

Yang perlu terpasang di laptop:

* **Python 3.12** dari https://www.python.org/downloads/ (saat instalasi centang *Add python.exe to PATH*)
* **Node.js 20 atau lebih baru** dari https://nodejs.org (hanya untuk dashboard)

* **Git** dari https://git-scm.com (hanya jika mengambil project lewat `git clone`)

**Ambil project.** Buka PowerShell di folder tempat project akan disimpan, lalu jalankan:

```powershell
git clone https://github.com/IkhsanFdlhVndmy/ProjectPSD.git
```

Bisa juga lewat GitHub Desktop (File, Clone repository) atau tombol **Code**, **Download ZIP** di halaman GitHub lalu ekstrak.

**Masuk ke folder project.** Semua perintah di README ini dijalankan dari folder ini.

```powershell
cd ProjectPSD
```

> Jika project disimpan di tempat lain, sesuaikan alamatnya, misalnya `cd D:\ProjectPSD\ProjectPSD`. Pastikan di folder itu ada file `requirements.txt` dan folder `frontend`.

**Langkah 1. Buat virtual environment.** Folder `.venv` berisi Python khusus project ini supaya tidak bentrok dengan Python lain di laptop.

```powershell
python -m venv .venv
```

> Jika folder `.venv` sudah ada, lewati langkah ini. Menjalankannya lagi saat backend atau notebook masih berjalan akan memunculkan `Permission denied: ...\.venv\Scripts\python.exe`, karena file itu sedang dipakai.
>
> Perintah di README ditulis untuk PowerShell. Jika memakai Git Bash, ganti garis miring terbalik dengan garis miring biasa, misalnya `.venv/Scripts/python -m pip install -r requirements.txt`.

**Langkah 2. Pasang library Python** (pandas, scikit-learn, matplotlib, seaborn, JupyterLab, FastAPI, dan lainnya). Proses ini butuh beberapa menit.

```powershell
.venv\Scripts\python -m pip install -r requirements.txt
```

**Langkah 3. Daftarkan kernel notebook.** Kernel adalah mesin yang menjalankan kode di notebook. Perintah ini membuat kernel bernama **Python (PSD .venv)** yang memakai library dari Langkah 2.

```powershell
.venv\Scripts\python -m ipykernel install --sys-prefix --name psd --display-name "Python (PSD .venv)"
```

**Langkah 4. Pasang library frontend** (hanya jika ingin menjalankan dashboard).

```powershell
npm --prefix frontend install
```

**Langkah 5. Siapkan API key Groq** (opsional, untuk fitur AI). Salin `.env.example` menjadi `.env`, lalu buka `.env` dan isi `GROQ_API_KEY` dengan key gratis dari https://console.groq.com/keys. File `.env` tidak ikut ter-commit ke GitHub. Tanpa key, dashboard tetap jalan, hanya saja ringkasan AI tidak aktif dan Asisten Data menampilkan potongan informasi dashboard apa adanya.

```powershell
Copy-Item .env.example .env
```

Persiapan selesai. Lanjutkan ke **Menjalankan dashboard di lokal** untuk membuka aplikasinya, atau ke **Tutorial menjalankan notebook** untuk presentasi sains data.

## Menjalankan dashboard di lokal

Dashboard terdiri dari dua bagian:

* **Backend** (FastAPI, Python) di port **8000**. Menyediakan data, chatbot, dan rekomendasi.
* **Frontend** (React) yang menampilkan halaman web.

Ada dua cara menjalankannya. Untuk presentasi atau sekadar membuka dashboard, pakai **Cara 1**.

> Contoh perintah di bawah memakai PowerShell. Di Git Bash, ganti `\` dengan `/`, misalnya `.venv/Scripts/python -m uvicorn backend.main:app --port 8000`.

### Cara 1. Satu terminal (disarankan)

Backend sekaligus menyajikan frontend yang sudah di-build, jadi cukup satu terminal dan satu alamat.

**1. Build frontend.** Cukup sekali, dan diulang hanya jika kode di folder `frontend` diubah. Tunggu sampai muncul tulisan `✓ built in ...`.

```powershell
npm --prefix frontend run build
```

**2. Jalankan backend.** Biarkan terminal ini tetap terbuka selama dashboard dipakai.

```powershell
.venv\Scripts\python -m uvicorn backend.main:app --port 8000
```

Backend sudah siap jika di terminal muncul:

```
INFO:     Application startup complete.
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
```

**3. Buka dashboard** di browser: http://localhost:8000

### Cara 2. Mode pengembangan (dua terminal)

Pakai cara ini jika sedang mengubah kode frontend, karena halaman langsung diperbarui setiap kali file disimpan.

**Terminal pertama, backend:**

```powershell
.venv\Scripts\python -m uvicorn backend.main:app --reload --port 8000
```

**Terminal kedua, frontend:**

```powershell
npm --prefix frontend run dev
```

Frontend sudah siap jika muncul:

```
VITE v6.4.6  ready in ... ms
➜  Local:   http://localhost:5173/
```

Buka dashboard di http://localhost:5173. Kedua terminal harus tetap terbuka.

### Memastikan backend dan frontend sudah berjalan

| Yang dicek | Caranya | Tanda berhasil |
|---|---|---|
| Backend hidup | Buka http://localhost:8000/api/health | Muncul teks `{"status":"ok","ai_aktif":...,"jumlah_potongan_pengetahuan":67}` |
| AI aktif | Lihat nilai `ai_aktif` di alamat yang sama | `true` jika `GROQ_API_KEY` di `.env` sudah diisi, `false` jika belum |
| Data terbaca | Buka http://localhost:8000/api/data | Muncul data JSON panjang berisi 38 provinsi |
| Frontend tampil | Buka http://localhost:8000 (Cara 1) atau http://localhost:5173 (Cara 2) | Halaman Beranda dengan empat angka utama dan peta |
| Frontend terhubung ke backend | Lihat halaman Beranda | Angka dan peta muncul. Jika tertulis "Data tidak dapat dimuat", backend belum berjalan |
| Chatbot | Klik **Tanya Asisten Data** di kanan bawah, lalu klik "Apa isi dashboard ini?" | Muncul jawaban. Status di bawah judul panel menunjukkan apakah AI aktif |

Pengecekan backend juga bisa dari terminal lain:

```powershell
curl.exe http://localhost:8000/api/health
```

### Menghentikan dashboard

Klik terminal yang menjalankan server, lalu tekan **Ctrl + C**. Pada Cara 2, lakukan di kedua terminal.

### Menjalankan ulang setelah ada perubahan kode

| Yang berubah | Yang perlu dilakukan |
|---|---|
| File di folder `backend` (misalnya chatbot) | Hentikan backend dengan **Ctrl + C**, lalu jalankan lagi perintah uvicorn. Jika memakai `--reload`, backend otomatis memuat ulang sendiri |
| File di folder `frontend` dengan Cara 1 | Jalankan lagi `npm --prefix frontend run build`, lalu tekan **Ctrl + F5** di browser |
| File di folder `frontend` dengan Cara 2 | Tidak perlu apa apa, halaman di http://localhost:5173 otomatis diperbarui |
| File `.env` (API key atau model) | Hentikan backend lalu jalankan lagi, karena `.env` hanya dibaca saat backend mulai |

## Tutorial menjalankan notebook untuk presentasi

Notebook `notebooks/PSD_7_Tahap_Visualisasi_Data.ipynb` adalah inti sains data. Isinya berurutan dari sumber masalah sampai tahap 7, setiap tahap punya penjelasan, kode, tabel, dan grafik. Ada dua cara membukanya. Pilih salah satu.

### Cara A. JupyterLab (disarankan untuk presentasi)

**1. Buka JupyterLab.** Jalankan perintah di bawah. Browser akan terbuka otomatis dan langsung menampilkan notebook.

```powershell
.venv\Scripts\jupyter-lab.exe notebooks\PSD_7_Tahap_Visualisasi_Data.ipynb
```

> Pakai perintah di atas persis seperti tertulis, jangan `jupyter lab` biasa. Perintah `jupyter lab` biasa bisa menjalankan Jupyter dari Python lain di laptop yang tidak punya library project, sehingga muncul error `ModuleNotFoundError`.

**2. Pastikan kernelnya benar.** Lihat pojok kanan atas notebook. Harus tertulis **Python (PSD .venv)**. Jika tertulis lain, klik tulisan itu lalu pilih **Python (PSD .venv)**.

**3. Jalankan semua sel.** Klik menu **Run**, lalu **Run All Cells**. Tunggu sekitar 30 detik sampai semua sel selesai. Sel yang selesai ditandai angka di kirinya, misalnya `[12]`. Sel yang masih berjalan ditandai `[*]`.

**4. Jalankan satu sel saja (opsional).** Klik sel, lalu tekan **Shift + Enter**. Cara ini cocok saat presentasi jika ingin menjalankan kode di depan dosen satu per satu. Jalankan dari atas ke bawah karena setiap sel memakai hasil sel sebelumnya.

**5. Mode presentasi (opsional).** Klik menu **View**, lalu **Simple Interface** (atau tekan **Ctrl + Shift + D**) agar tampilan lebih bersih. Tekan **Ctrl + B** untuk menyembunyikan panel kiri.

**6. Menutup JupyterLab.** Simpan dengan **Ctrl + S**, tutup tab browser, lalu kembali ke PowerShell dan tekan **Ctrl + C**.

### Cara B. VS Code

1. Pasang ekstensi **Python** dan **Jupyter** dari Microsoft di VS Code.
2. Buka folder project lewat **File**, lalu **Open Folder**, pilih `D:\ProjectPSD\ProjectPSD`.
3. Buka file `notebooks/PSD_7_Tahap_Visualisasi_Data.ipynb`.
4. Klik **Select Kernel** di kanan atas, pilih **Jupyter Kernel**, lalu **Python (PSD .venv)**. Bisa juga pilih **Python Environments**, lalu `.venv`.
5. Klik **Run All** di toolbar notebook.

### Urutan presentasi yang disarankan

Gulir notebook dari atas. Setiap judul besar adalah satu tahap.

| Bagian notebook | Yang disampaikan ke dosen |
|---|---|
| Sumber masalah dan target pengguna | Kenapa topik ini penting dan siapa pemakai hasilnya |
| Tahap 1. Acquire | Asal data (Kaggle, dari Kemendikbudristek), 39 baris dan 14 kolom |
| Tahap 2. Parse | Merapikan nama kolom, membuang kolom kosong, memastikan tipe angka |
| Tahap 3. Filter | Cek nilai kosong, duplikat, dan negatif, membuang baris Luar Negeri |
| Tahap 4. Mine | Fitur rasio, outlier, korelasi, pemilihan k, K-Means, label otomatis, validasi, rekomendasi |
| Tahap 5. Represent | Pemetaan pertanyaan pengguna ke bentuk grafik |
| Tahap 6. Refine | Perbandingan grafik sebelum dan sesudah diperhalus |
| Tahap 7. Interact | Fitur dashboard dan peran AI, lanjut demo dashboard |
| Kesimpulan | Jawaban atas masalah dan keterbatasan |

### Menjalankan ulang notebook tanpa membukanya

Perintah ini mengeksekusi notebook dari awal sampai akhir, lalu memperbarui `data/processed`, `reports/figures`, dan output di dalam notebook. Pakai jika data mentah diganti. Setelah itu hentikan backend dengan Ctrl + C lalu jalankan lagi agar data baru terbaca.

```powershell
.venv\Scripts\python pipeline/run_pipeline.py
```

## Isi dashboard

| Halaman | Isi |
|---|---|
| Beranda | Panduan 3 langkah, empat angka utama nasional, peta kelompok provinsi, daftar provinsi yang perlu didahulukan, dan ringkasan tiga kelompok |
| Peringkat Provinsi | Urutan 38 provinsi untuk satu indikator, terburuk di atas |
| Kelompok Provinsi | Masalah utama dan tindakan tiap kelompok, radar kekuatan dan kelemahan, tabel warna, dan validasi |
| Bandingkan | Scatter plot dua indikator dan daftar provinsi yang lemah di keduanya |
| Tabel Data | Semua angka per provinsi, bisa diurutkan dan diunduh |
| Tentang Data | Sumber masalah, pengguna, manfaat, peran AI, 7 tahap, evaluasi jumlah kelompok, galeri grafik notebook |

Klik provinsi di mana pun (peta, daftar, grafik, tabel, atau kotak **Cari provinsi**) untuk membuka panel detail berisi perbandingan dengan nasional dan rekomendasi tindakan. Tombol **Tanya Asisten Data** di kanan bawah membuka chatbot.

## Ringkasan hasil

| Kelompok | Provinsi | Fokus tindakan |
|---|---|---|
| Prioritas Tinggi | Papua Pegunungan, Papua Selatan, Papua Tengah | Pemerataan dan kualifikasi guru serta pembangunan ruang kelas baru |
| Perlu Perhatian | 28 provinsi | Rehabilitasi dan revitalisasi ruang kelas |
| Relatif Layak | DKI Jakarta, Jawa Barat, DI Yogyakarta, Kalimantan Timur, Bali, Banten, Kepulauan Riau | Penambahan guru di wilayah padat |

K-Means dengan k = 3 (Silhouette 0,366, DBI 0,942). Label tervalidasi oleh angka putus sekolah dan angka mengulang yang tidak dipakai saat pelatihan.

## Peran AI

1. **Asisten Data (chatbot RAG).** `dashboard_data.json` dipecah menjadi 67 potongan teks, termasuk panduan isi, manfaat, cara memakai, dan arti istilah dashboard. Setiap pertanyaan dicari potongan paling relevan dengan TF-IDF, lalu hanya potongan itu yang dikirim ke model Groq. Pertanyaan di luar konteks dashboard ditolak dan bagian dashboard yang dipakai ditampilkan di bawah jawaban.
2. **Ringkasan rekomendasi.** Angka rekomendasi dihitung dengan aturan transparan di notebook (tahap 4.7). AI hanya merangkum angka tersebut menjadi ringkasan kebijakan di panel detail provinsi.

AI tidak dipakai untuk membentuk kelompok provinsi. Model default adalah `openai/gpt-oss-120b`, karena Llama 3.3 70B sudah dihentikan Groq pada Agustus 2026. Model bisa diganti lewat `GROQ_MODEL` di `.env`.

## Mengatasi masalah

| Gejala | Penyebab dan solusi |
|---|---|
| `python` tidak dikenali | Python belum masuk PATH. Pasang ulang Python dan centang *Add python.exe to PATH* |
| `ModuleNotFoundError: No module named 'seaborn'` di notebook | Kernel salah. Pilih kernel **Python (PSD .venv)**, atau ulangi Langkah 3 di Persiapan |
| Kernel **Python (PSD .venv)** tidak muncul | Ulangi Langkah 3, lalu tutup dan buka lagi JupyterLab atau VS Code |
| PowerShell menolak menjalankan script | Jalankan `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` sekali, lalu coba lagi |
| Port 8000 sudah dipakai | Ganti port, misalnya `--port 8001`, lalu buka http://localhost:8001 |
| Dashboard menampilkan "Data tidak dapat dimuat" | Backend belum berjalan. Jalankan perintah uvicorn di atas |
| Peta kosong tanpa latar | Laptop tidak terhubung internet. Latar peta diambil dari OpenStreetMap, titik provinsi tetap tampil |
| Asisten Data menulis "API key Groq tidak valid" | Periksa `GROQ_API_KEY` di `.env`, lalu jalankan ulang backend |
