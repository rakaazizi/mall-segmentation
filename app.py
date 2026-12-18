"""Pembungkus Streamlit untuk website HTML/CSS/JS (Customer Segmentation Mall)."""
from pathlib import Path

import streamlit as st
import streamlit.components.v1 as components

st.set_page_config(page_title="Customer Segmentation (Mall)", page_icon="🛍️", layout="wide")

# Hilangkan padding bawaan Streamlit supaya website tampil penuh
st.markdown(
    """
    <style>
      .block-container {padding: 0 !important; max-width: 100% !important;}
      header[data-testid="stHeader"] {display: none;}
      footer {display: none;}
    </style>
    """,
    unsafe_allow_html=True,
)

base = Path(__file__).parent
html = (base / "index.html").read_text(encoding="utf-8")
css = (base / "style.css").read_text(encoding="utf-8")
js = (base / "script.js").read_text(encoding="utf-8")

# Gabungkan CSS dan JS ke dalam satu HTML karena akan dirender di dalam iframe
html = html.replace('<link rel="stylesheet" href="style.css">', f"<style>{css}</style>")
html = html.replace('<script src="script.js"></script>', f"<script>{js}</script>")

components.html(html, height=1400, scrolling=True)
