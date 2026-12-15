"""API dashboard PSD.

Jalankan dari folder root project:
    .venv\\Scripts\\python -m uvicorn backend.main:app --reload --port 8000
"""
from __future__ import annotations

import logging
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")

from .knowledge import KnowledgeBase, angka, load_data  # noqa: E402
from .llm import SYSTEM_CHAT, SYSTEM_REKOMENDASI, GroqLLM  # noqa: E402

log = logging.getLogger("psd")
DATA = load_data()
KB = KnowledgeBase(DATA)
LLM = GroqLLM()
PROV = {p["nama"]: p for p in DATA["provinsi"]}
CACHE_REKOMENDASI: dict[str, str] = {}

app = FastAPI(title="API Dashboard PSD Kelayakan SD", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class Pesan(BaseModel):
    role: str = Field(pattern="^(user|assistant)$")
    content: str = Field(max_length=4000)


class KonteksLayar(BaseModel):
    tab: str | None = None
    provinsi: str | None = None
    cluster: str | None = None
    indikator: str | None = None


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1000)
    history: list[Pesan] = Field(default_factory=list)
    layar: KonteksLayar = Field(default_factory=KonteksLayar)


class RekomendasiRequest(BaseModel):
    provinsi: str


@app.get("/api/health")
def health():
    return {"status": "ok", "ai_aktif": LLM.aktif, "model": LLM.model if LLM.aktif else None,
            "jumlah_potongan_pengetahuan": len(KB.chunks)}


@app.get("/api/data")
def data():
    return DATA


def _teks_layar(l: KonteksLayar) -> str:
    bagian = []
    if l.tab:
        bagian.append(f"halaman {l.tab}")
    if l.provinsi:
        bagian.append(f"provinsi terpilih {l.provinsi}")
    if l.cluster and l.cluster != "Semua":
        bagian.append(f"filter cluster {l.cluster}")
    if l.indikator:
        bagian.append(f"indikator grafik {DATA['label_fitur'].get(l.indikator, l.indikator)}")
    return ", ".join(bagian) or "halaman Beranda"


@app.post("/api/chat")
def chat(req: ChatRequest):
    potongan = KB.cari(req.message, provinsi_terpilih=req.layar.provinsi)
    konteks = "\n\n".join(f"[{c.judul}]\n{c.teks}" for c in potongan)
    sumber = [c.judul for c in potongan]
    if not LLM.aktif:
        # Tanpa API key: tampilkan potongan paling relevan apa adanya (tanpa dirangkai AI)
        teratas = [c for c in potongan if c.id != "nasional"][:2] or potongan[:1]
        return {
            "answer": "Berikut informasi dari dashboard yang paling sesuai dengan pertanyaan Anda.\n\n"
                      + "\n\n".join(f"**{c.judul}**\n{c.teks[:700]}" for c in teratas),
            "sources": sumber, "ai": False,
        }
    pesan = [{"role": m.role, "content": m.content} for m in req.history[-6:]]
    pesan.append({"role": "user", "content": (
        f"KONTEKS (hasil pencarian dari data dashboard):\n{konteks}\n\n"
        f"Yang sedang dilihat pengguna: {_teks_layar(req.layar)}.\n\n"
        + "".join(f"Tafsiran kata pengguna (sebutkan singkat di awal jawaban): {t}\n\n" for t in KB.tafsiran(req.message))
        + f"PERTANYAAN: {req.message}"
    )})
    try:
        jawaban = LLM.tanya(SYSTEM_CHAT, pesan)
    except Exception as e:  # noqa: BLE001
        log.exception("Groq gagal")
        raise HTTPException(502, _pesan_error(e)) from e
    return {"answer": jawaban, "sources": sumber, "ai": True}


def _pesan_error(e: Exception) -> str:
    t = str(e)
    if "invalid_api_key" in t or "401" in t:
        return "API key Groq tidak valid. Periksa GROQ_API_KEY di file .env."
    if "model_not_found" in t or "decommissioned" in t or "404" in t:
        return f"Model {LLM.model} tidak tersedia di Groq. Ganti GROQ_MODEL di file .env."
    if "rate_limit" in t or "429" in t:
        return "Kuota gratis Groq sedang habis. Coba lagi beberapa saat."
    return f"Gagal menghubungi Groq ({type(e).__name__})."


def _data_rekomendasi(p: dict) -> str:
    lab, nas = DATA["label_fitur"], DATA["nasional"]
    ind = "\n".join(
        f"- {lab[f]}: {angka(p['indikator'][f], 2)} (nasional {angka(nas[f], 2)})"
        for f in DATA["fitur_model"] + DATA["fitur_pendukung"]
    )
    rek = "\n".join(
        f"- {r['jenis']} ({r['aspek']}): {r['alasan']}. Perkiraan kebutuhan {angka(r['kebutuhan'], 0)} {r['satuan']}."
        for r in p["rekomendasi"]
    ) or "- Tidak ada indikator di bawah standar."
    return (f"Provinsi: {p['nama']}\nCluster: {p['cluster']}\nPeringkat kebutuhan: {p['peringkat']} dari 38 "
            f"(IKI {angka(p['IKI'], 1)})\nFokus: {p['fokus']}\nIndikator:\n{ind}\nRekomendasi berbasis aturan:\n{rek}")


@app.post("/api/rekomendasi")
def rekomendasi(req: RekomendasiRequest):
    p = PROV.get(req.provinsi)
    if not p:
        raise HTTPException(404, "Provinsi tidak ditemukan")
    hasil = {"provinsi": p["nama"], "rekomendasi": p["rekomendasi"], "ai": LLM.aktif, "narasi": None}
    if not LLM.aktif:
        return hasil
    if p["nama"] not in CACHE_REKOMENDASI:
        try:
            CACHE_REKOMENDASI[p["nama"]] = LLM.tanya(
                SYSTEM_REKOMENDASI, [{"role": "user", "content": f"DATA:\n{_data_rekomendasi(p)}"}], max_tokens=500)
        except Exception as e:  # noqa: BLE001
            log.exception("Groq gagal")
            hasil["error"] = _pesan_error(e)
            return hasil
    hasil["narasi"] = CACHE_REKOMENDASI[p["nama"]]
    return hasil


# Grafik statis hasil notebook (tahap 4 sampai 6) untuk galeri di tab Data & Metode
FIGURES = ROOT / "reports" / "figures"
if FIGURES.exists():
    app.mount("/figures", StaticFiles(directory=FIGURES), name="figures")

# Sajikan hasil build frontend jika sudah ada (mode produksi, satu port)
DIST = ROOT / "frontend" / "dist"
if DIST.exists():
    app.mount("/assets", StaticFiles(directory=DIST / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str):
        target = (DIST / path).resolve()
        if path and target.is_file() and target.is_relative_to(DIST.resolve()):
            return FileResponse(target)
        return FileResponse(DIST / "index.html")
