"""Menjalankan ulang seluruh pipeline sains data (notebook 7 tahap visualisasi).

Pemakaian dari folder root project:
    .venv\Scripts\python pipeline/run_pipeline.py

Hasil: data/processed/*.csv, data/processed/dashboard_data.json, dan reports/figures/*.png
"""
from pathlib import Path

import nbformat
from nbclient import NotebookClient

ROOT = Path(__file__).resolve().parent.parent
NB = ROOT / "notebooks" / "PSD_7_Tahap_Visualisasi_Data.ipynb"

nb = nbformat.read(NB, as_version=4)
NotebookClient(nb, timeout=600, kernel_name="psd", resources={"metadata": {"path": str(NB.parent)}}).execute()
nbformat.write(nb, NB)
print("Pipeline selesai. Notebook, data/processed, dan reports/figures sudah diperbarui.")
