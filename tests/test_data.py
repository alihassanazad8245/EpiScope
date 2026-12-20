"""CSV and PDF outputs are part of the numerical interface."""

import io
import pytest
from pypdf import PdfReader
from core.analysis import DEFAULT, simulate
from data.dataset_generator import (
    SAMPLE,
    HEADER,
    LABEL,
    observations,
    generate_sample_sir_csv,
    csv_export,
)
from core.report_generator import generate_pdf_report

TITLE = ",".join(HEADER) + "\n"


def test_exact_sample_and_processed_output():
    sample = generate_sample_sir_csv()
    assert sample == SAMPLE.read_text(encoding="utf8")
    d = observations(sample)
    assert len(d["I"]) == 61 and d["synthetic"] and not d["warning"]
    assert d["person_days"] == 88529.5
    assert d["peak"] == 31 and max(d["I"]) == 3247
    out = csv_export(d, processed=True)
    assert "net_infected_change_per_day" in out and LABEL in out
    assert len(out.splitlines()) == 63


@pytest.mark.parametrize(
    "bad",
    [
        "",
        "day,infected\n0,1\n",
        TITLE,
        TITLE + "0,1,2,3",
        TITLE + "0,8,2,0\n1,7,,1",
        TITLE + "0,8,2,0\n1,7,3,-1",
        TITLE + "0,8,2,0\n0,7,3,0",
        TITLE + "1,8,2,0\n0,7,3,0",
        TITLE + "0,8,2,0\n1,7,3,1",
        TITLE + "0,8,2,0\n1,7,hi,1",
        TITLE + "0,8,2,0\n1,7,nan,1",
        TITLE + "0,8,2,0\ninf,7,2,1",
        TITLE + "0,8,2,0\n1,7,2,1,3",
        TITLE + "0,0,0,0\n1,0,0,0",
        TITLE + '0,8,2,0\n1,"7,2,1',
        TITLE + "0,8,2,0\n1,7,=2,1",
        pytest.param("x" * 1000001, id="oversize"),
        pytest.param(
            TITLE + "".join(f"{j},9,1,0\n" for j in range(10001)), id="too-many-rows"
        ),
    ],
)
def test_rejection(bad):
    with pytest.raises(ValueError):
        observations(bad)


def test_warning_and_irregular_intervals():
    d = observations("\ufeff" + TITLE + "1,7,2,1\n2,8,2,0\n3.5,7,2,1")
    assert d["warning"] and not d["synthetic"]
    assert d["person_days"] == 5


@pytest.mark.parametrize(
    "change",
    [
        {},
        dict(method="Euler", duration=5),
        dict(infected=0),
        dict(population=10000000, beta=1, gamma=0.01, step=0.1, duration=365),
    ],
)
def test_exports_roundtrip_and_pdf(change):
    r = simulate(DEFAULT | change)
    csv = csv_export(r)
    d = observations(csv)
    for k in ["t", "S", "I", "R"]:
        assert r[k] == d[k]
    assert d["synthetic"]
    doc = PdfReader(io.BytesIO(generate_pdf_report(r)))
    assert len(doc.pages) == 2
    first, second = [page.extract_text() for page in doc.pages]
    assert r["p"]["method"] in first
    assert f"{max(r['I']):,.0f}" in first
    assert "RK4 error" in second and "Euler error" in second
    assert (
        "still rising" in first
        if change.get("duration") == 5
        else "Assumptions" in first
    )


def test_exact_minimum_spacing_and_mixed_newlines():
    d = observations(TITLE + "1,9,1,0\r1.000001,8,2,0\r")
    assert d["rate"] == [1e6, 1e6]
    assert d["person_days"] == pytest.approx(1.5e-6)
    with pytest.raises(ValueError, match="at least"):
        observations(TITLE + "1,9,1,0\n1.00000099,8,2,0")


def test_pdf_half_count_and_coarse_integral_warning():
    params = DEFAULT | dict(
        population=2, infected=1, beta=0, gamma=0.5, method="Euler", step=1, duration=1
    )
    r = simulate(params)
    assert r["I"][-1] == r["R"][-1] == 0.5
    pdf = PdfReader(io.BytesIO(generate_pdf_report(r)))
    text = pdf.pages[0].extract_text().split()
    assert text[text.index("Final") + 2] == "1"
    r = simulate(
        DEFAULT
        | dict(population=100, infected=99, beta=1, gamma=0.01, step=1, duration=30)
    )
    pdf = PdfReader(io.BytesIO(generate_pdf_report(r)))
    assert "integral exceeds" in pdf.pages[1].extract_text()
