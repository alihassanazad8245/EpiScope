"""Two print-ready pages with vector charts, built entirely in memory."""

from io import BytesIO
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import simpleSplit
from reportlab.pdfgen.canvas import Canvas

from core.analysis import count_label

INK, MUTED, LINE = "#182239", "#505e76", "#dde2ed"
VIOLET, BLUE, RED, GREEN = "#6446d6", "#2667db", "#d8314a", "#008263"


def generate_pdf_report(run):
    buf = BytesIO()
    c = Canvas(buf, pagesize=A4)
    c.setTitle("EpiScope | Closed population simulation")
    c.setAuthor("EpiScope")
    p = run["p"]
    n = p["population"]
    peak = run["peak"]
    status = run["root"]["status"]

    def text(x, y, s, size=10, color=INK, bold=False, right=False):
        c.setFillColor(HexColor(color))
        c.setFont("Helvetica-Bold" if bold else "Helvetica", size)
        (c.drawRightString if right else c.drawString)(x, y, str(s))

    def paragraph(y, s):
        for line in simpleSplit(s, "Helvetica", 10.5, 500):
            text(42, y, line, 10.5, MUTED)
            y -= 15
        return y

    def rule(y):
        c.setStrokeColor(HexColor(LINE))
        c.setLineWidth(0.7)
        c.line(42, y, 553, y)

    def page(no, title):
        text(42, 795, "EpiScope", 17, VIOLET, True)
        text(553, 796, "SIR MODEL    /    SYNTHETIC SIMULATION", 9, MUTED, True, True)
        rule(781)
        text(42, 743, title, 23, INK, True)
        rule(53)
        text(42, 34, "EpiScope     /     Closed population model", 9, MUTED)
        text(553, 34, f"{no}   /   2", 9, VIOLET, True, True)

    def stats(y, items):
        w = 511 / len(items)
        c.setFillColor(HexColor("#f4f5fc"))
        c.roundRect(42, y - 54, 511, 54, 7, fill=1, stroke=0)
        for j, (label, value) in enumerate(items):
            x = 55 + w * j
            text(x, y - 17, label, 9, MUTED)
            size = min(14, (w - 22) / c.stringWidth(value, "Helvetica-Bold", 1))
            text(x, y - 39, value, size, INK, True)

    def chart(top, height, series, ymax, mark=False):
        left = 111
        width = 431
        bottom = top - height
        t = run["t"]

        def x(day):
            return left + width * day / t[-1]

        def y(v):
            return bottom + height * v / ymax

        for j, (name, _, color) in enumerate(series):
            text(105 + j * 138, top + 18, name, 10, color, True)
        for k in range(5):
            level = y(ymax * k / 4)
            c.setLineWidth(0.5)
            c.setStrokeColor(HexColor(LINE))
            c.line(left, level, 542, level)
            text(
                left - 8,
                level - 3,
                f"{ymax*k/4:,.2f}".rstrip("0").rstrip("."),
                8,
                MUTED,
                right=True,
            )
        for k in range(6):
            day = t[-1] * k / 5
            text(x(day) - 4, bottom - 15, f"{day:g}", 8, MUTED)
        text(42, bottom - 15, "Day", 8, MUTED)
        for j, (_, values, color) in enumerate(series):
            path = c.beginPath()
            path.moveTo(left, y(values[0]))
            for day, v in zip(t[1:], values[1:]):
                path.lineTo(x(day), y(v))
            c.setStrokeColor(HexColor(color))
            c.setLineWidth(1.9)
            if len(series) == 2 and j:
                c.setDash(5, 3)
            c.drawPath(path)
            c.setDash()
        if mark and status == "crossed":
            c.setFillColor(HexColor(RED))
            c.setStrokeColor(HexColor("#ffffff"))
            c.circle(x(t[peak]), y(run["I"][peak]), 3.8, fill=1)

    page(1, "Infection spread over time")
    text(
        42,
        716,
        f"{p['method']}     /     {p['duration']} {'day' if p['duration']==1 else 'days'}     /     Step {p['step']:g} day     /     Population {n:,}",
        11,
        MUTED,
    )
    text(42, 682, "Starting conditions", 14, INK, True)
    paragraph(
        660,
        f"Susceptible {n-p['infected']-p['recovered']:,}      Infected {p['infected']:,}      Recovered {p['recovered']:,}",
    )
    paragraph(
        641,
        f"Transmission {p['beta']:g} per day      Recovery {p['gamma']:g} per day      Initial effective reproduction number {run['effective']:.3f}",
    )
    label = "Peak infected" if status == "crossed" else "Highest in window"
    stats(
        618,
        [
            (label, count_label(run["I"][peak])),
            ("Day of maximum", "None" if status == "none" else f"{run['t'][peak]:g}"),
            ("Final infected", count_label(run["I"][-1])),
            ("Final recovered", count_label(run["R"][-1])),
        ],
    )
    text(42, 535, "Population by group (people)", 14, INK, True)
    chart(
        482,
        185,
        [
            ("Susceptible", run["S"], BLUE),
            ("Infected", run["I"], RED),
            ("Recovered", run["R"], GREEN),
        ],
        n,
        True,
    )
    text(42, 245, "Reading the curves", 14, INK, True)
    end = paragraph(223, run["summary"])
    paragraph(
        end - 6,
        f"By day {p['duration']}, about {count_label(run['S'][-1])} remain susceptible. Counts are rounded independently. The highest count is taken from the computed time grid.",
    )
    text(42, 133, "Assumptions and limits", 14, INK, True)
    paragraph(
        111,
        "The model assumes uniform mixing, constant rates, lasting immunity and no births, deaths or migration. This is an educational scenario. It does not predict clinical outcomes or fit historical observations.",
    )
    c.showPage()
    page(2, "How the numerical methods compare")
    text(
        42,
        715,
        f"Active infections at the same step of {p['step']:g} day (people)",
        11,
        MUTED,
    )
    e, r = run["compare"]["Euler"], run["compare"]["RK4"]
    chart(
        660,
        143,
        [("RK4", r["I"], VIOLET), ("Euler (dashed)", e["I"], "#B86B09")],
        max(1, r["high"], e["high"]) * 1.05,
    )

    def high(row):
        return (
            f"{row['high']:,.1f} on day {row['day']:g}"
            if row["high"]
            else "No infections"
        )

    stats(
        478,
        [
            ("Euler high in window", high(e)),
            ("RK4 high in window", high(r)),
            (
                "Largest gap (people)",
                f"{run['gap']:,.2f}" if run["gap"] >= 0.01 else f"{run['gap']:.3g}",
            ),
        ],
    )
    text(42, 395, "Step refinement", 14, INK, True)
    paragraph(
        375,
        f"Root mean square error in infected people at the original sample times, relative to a finer RK4 run with step {p['step']/16:g} day. This measures numerical disagreement. The reference is approximate.",
    )
    for j, cols in enumerate(
        [("Step (days)", "Euler error", "RK4 error")]
        + [
            (f"{v['step']:g}", f"{v['Euler']:.5g}", f"{v['RK4']:.5g}")
            for v in run["errors"]
        ]
    ):
        for pos, s in zip((46, 229, 410), cols):
            text(pos, 330 - j * 21, s, 10, VIOLET if not j else INK, not j)
        rule(323 - j * 21)
    text(42, 230, "Checks on the selected solution", 14, INK, True)
    root = run["root"]
    explanation = (
        f"Linear interpolation and bisection place the growth threshold near day {root['day']:.3f}. The continuous SIR peak formula gives {run['theory']:,.2f} infected people."
        if status == "crossed"
        else run["summary"]
    )
    end = paragraph(208, explanation)
    end = paragraph(
        end - 10,
        f"New infections from the fall in susceptible people: {run['depletion']:,.2f}. "
        f"Trapezoidal check: {run['incidence']:,.2f}. "
        + (
            "The integral exceeds the initial susceptible count. Use a smaller step."
            if run["quadrature_overshoot"]
            else "Both exclude initial infections."
        ),
    )
    paragraph(
        end - 10,
        f"Maximum population drift |S + I + R - N| is {run['drift']:.2e} people. Conservation alone does not guarantee that a solver has placed the peak correctly.",
    )
    c.showPage()
    c.save()
    return buf.getvalue()
