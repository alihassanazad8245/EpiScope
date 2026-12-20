"""Streamlit entry point. Python owns mathematics, validation and reports."""

import base64
from pathlib import Path
import streamlit as st
from core.analysis import DEFAULT, STEPS, model_for, simulate
from core.sir_model import SIRModel
from data.dataset_generator import SAMPLE, csv_export, observations
from core.report_generator import generate_pdf_report

BASE = Path(__file__).resolve().parent
ASSETS = BASE / "assets"


def read(path):
    return path.read_text(encoding="utf8")


def encode(blob):
    return base64.b64encode(blob).decode("ascii")


st.set_page_config(
    page_title="EpiScope · SIR simulator",
    page_icon="data:image/svg+xml;base64," + encode((ASSETS / "logo.svg").read_bytes()),
    layout="wide",
)


@st.cache_data(max_entries=12, show_spinner=False)
def scenario(params):
    run = simulate(params)
    run["csv"] = csv_export(run)
    run["pdf"] = encode(generate_pdf_report(run))
    return run


def apply_event():
    # Triggers are transient. Uploads only live in the current session.
    state = st.session_state
    event = state.lab.event
    state.revision += 1
    state.failure = None
    if not isinstance(event, dict):
        return
    action = event.get("action")
    try:
        if action == "run":
            params = event.get("params")
            model_for(params)
            state.run = scenario(params)
        elif action == "upload":
            state.upload = None
            result = observations(event.get("text"))
            result["csv"] = csv_export(result, processed=True)
            state.upload = result
        elif action == "clear":
            state.upload = None
    except (ValueError, OverflowError) as exc:
        state.failure = str(exc)


if "run" not in st.session_state:
    st.session_state.update(
        run=scenario(DEFAULT), upload=None, failure=None, revision=0
    )

# Only the outer page gutters and bundled font are global. Other styles are isolated.
font = encode((ASSETS / "inter.woff2").read_bytes())
st.html(
    """<style>
@font-face {font-family:EpiInter;src:url(data:font/woff2;base64,"""
    + font
    + """) format('woff2');font-weight:100 900;font-display:swap}
[data-testid="stMainBlockContainer"]{padding:0;max-width:none}
[data-testid="stHeader"]{display:none}
[data-testid="stMainBlockContainer"]>div{gap:0}
</style>"""
)

lab = st.components.v2.component(
    "episcope_lab",
    html='<div id="scope"></div>',
    css=read(ASSETS / "scope.css"),
    js="const icons="
    + read(ASSETS / "icons.json")
    + ";\n"
    + read(ASSETS / "charts.js")
    + "\n"
    + read(ASSETS / "ui.js"),
)
ss = st.session_state
lab(
    key="lab",
    on_event_change=apply_event,
    data={
        "run": ss.run,
        "defaults": DEFAULT,
        "steps": STEPS,
        "assumptions": SIRModel.ASSUMPTIONS,
        "sample": read(SAMPLE),
        "logo": read(ASSETS / "logo.svg"),
        "upload": ss.upload,
        "error": ss.failure,
        "rev": ss.revision,
    },
)
