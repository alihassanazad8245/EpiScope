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
PRESENTATION = BASE / "Academic Related" / "Presentation" / "EpiScope-Project-Presentation.mp4"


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


@st.dialog("Project presentation", width="large")
def show_presentation():
    # Keep the full MP4 out of the simulator's component data and initial page load.
    if not PRESENTATION.is_file() or PRESENTATION.stat().st_size < 1024:
        st.warning(
            "The presentation file is missing from this deployment. "
            "You can still read the Model guide."
        )
        return
    captions = PRESENTATION.with_suffix(".srt")
    st.video(
        PRESENTATION,
        subtitles={"English": captions} if captions.is_file() else None,
        autoplay=True,
        alt="An EpiScope simulation compares infection peaks and the Euler and RK4 methods.",
    )


def apply_event():
    # Triggers are transient. Uploads only live in the current session.
    state = st.session_state
    event = state.lab.event
    if not isinstance(event, dict):
        return
    action = event.get("action")
    if action == "watch":
        state.watch_presentation = True
        return
    state.revision += 1
    state.failure = None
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

# The native player sits outside the simulator's isolated component styles.
font = encode((ASSETS / "inter.woff2").read_bytes())
st.html(
    """<style>
@font-face {font-family:EpiInter;src:url(data:font/woff2;base64,"""
    + font
    + """) format('woff2');font-weight:100 900;font-display:swap}
[data-testid="stMainBlockContainer"]{padding:0;max-width:none}
[data-testid="stHeader"]{display:none}
[data-testid="stMainBlockContainer"]>div{gap:0}
/* Fit the complete 16:9 frame and the controls on short and wide screens. */
[data-testid="stDialog"]:has(video){
  padding:12px;background:#080e26aa;backdrop-filter:blur(4px)
}
[data-testid="stDialog"]>div:has(video){
  width:min(1280px, (100dvh - 104px) * 16 / 9 + 24px);
  max-width:100%;margin:auto;background:#14192e;border-radius:16px
}
[role="dialog"]:has(video)>h2{padding:15px 54px 15px 18px}
[role="dialog"]:has(video)>h2 p{font:650 17px/1.5 EpiInter,sans-serif;color:#f7f8ff}
[role="dialog"]:has(video)>button{
  color:#f7f8ff;top:8px;right:10px;width:40px;height:40px;border-radius:50%
}
[role="dialog"]:has(video)>button:hover{background:#343b5d}
[role="dialog"]:has(video)>div{padding:0 12px 12px}
[role="dialog"] video{aspect-ratio:16/9;background:black}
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

# Consume a shared link once so running a simulation won't reopen the player.
if st.query_params.get("watch") == "presentation":
    del st.query_params["watch"]
    ss.watch_presentation = True
if ss.pop("watch_presentation", False):
    show_presentation()
