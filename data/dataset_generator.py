"""Bounded CSV ingestion and reproducible model exports. No disk writes on upload."""

import csv
from decimal import Decimal, InvalidOperation
from io import StringIO
from math import isfinite
from pathlib import Path
from core.numerical_methods import RK4Solver
from core.sir_model import SIRModel
from core.analysis import first_derivative, trapezoid

LABEL = "SYNTHETIC SIMULATION DATA — NOT REAL COVID-19 OBSERVATIONS"
HEADER = ["day", "susceptible", "infected", "recovered"]
SAMPLE = Path(__file__).with_name("sample_sir_observations.csv")


def generate_sample_sir_csv():
    """Keep the original 61 daily samples, reconciling integer totals through S."""
    m = SIRModel(10000, 25, 0, beta=0.32, gamma=0.10, duration_days=60, step_size=0.1)
    r = RK4Solver(m).solve()
    lines = [
        "# " + LABEL,
        "# RK4 N=10000 I0=25 R0=0 beta=0.32 gamma=0.10 h=0.1",
        ",".join(HEADER),
    ]
    for day in range(61):
        i = round(r["I"][day * 10])
        recovered = round(r["R"][day * 10])
        lines.append(f"{day},{10000-i-recovered},{i},{recovered}")
    return "\n".join(lines) + "\n"


def csv_export(r, processed=False):
    out = StringIO()
    p = r.get("p")
    if p:
        out.write(
            f"# {LABEL}\n# {p['method']} beta={p['beta']} gamma={p['gamma']} h={p['step']}\n"
        )
    elif r["synthetic"]:
        out.write(f"# {LABEL}\n")
    writer = csv.writer(out, lineterminator="\n")
    keys = ["t", "S", "I", "R"]
    if processed:
        keys.append("rate")
    writer.writerow(HEADER + (["net_infected_change_per_day"] if processed else []))
    for row in zip(*(r[k] for k in keys), strict=True):
        writer.writerow(row)
    return out.getvalue()


def observations(text):
    """Accept only finite numeric compartment rows. Never interpolate missing data."""
    if (
        not isinstance(text, str)
        or len(text) > 1_000_000
        or len(text.encode("utf8")) > 1_000_000
    ):
        raise ValueError("Choose a CSV of at most 1 MB.")
    t, s, i, r = [], [], [], []
    header = False
    synthetic = False
    population = None
    warning = False
    previous_day = None
    elapsed = []
    for n, line in enumerate(StringIO(text.lstrip("\ufeff"), newline=None), 1):
        if not line.strip():
            continue
        if not header and line.startswith("#"):
            synthetic |= "SYNTHETIC SIMULATION DATA" in line
            continue
        try:
            row = next(csv.reader([line], strict=True))
        except csv.Error as exc:
            raise ValueError(f"Check CSV formatting on line {n}.") from exc
        if not header:
            if [v.strip().lower() for v in row] != HEADER:
                raise ValueError(
                    "Use exactly these columns in order — " + ",".join(HEADER)
                )
            header = True
            continue
        if len(t) >= 10_000:
            raise ValueError("Limit your file to 10,000 records.")
        if len(row) != 4 or any(not v.strip() for v in row):
            raise ValueError(f"Line {n} needs four values. Fill any missing cells.")
        try:
            day, sus, inf, rec = vals = list(map(float, row))
        except ValueError as exc:
            raise ValueError(
                f"Non-numeric value on line {n}. Enter numbers only."
            ) from exc
        if not all(isfinite(v) and 0 <= v <= 1e10 for v in vals):
            raise ValueError(
                f"Line {n} needs finite, non-negative values up to 10 billion."
            )
        if t and day <= t[-1]:
            raise ValueError(
                f"Duplicate or out-of-order day on line {n}. Sort days in strictly increasing order."
            )
        # The literal 1.000001 - 1 is just below 1e-6 in binary floating point.
        try:
            stamp = Decimal(row[0].strip())
        except InvalidOperation as exc:
            raise ValueError(f"Invalid day on line {n}.") from exc
        if previous_day is not None and stamp - previous_day < Decimal("0.000001"):
            raise ValueError(
                f"Leave at least 0.000001 day between records on line {n}."
            )
        if previous_day is None:
            origin = stamp
        previous_day = stamp
        elapsed.append(float(stamp - origin))
        total = sus + inf + rec
        if population is None:
            population = total
        if population < 1 or abs(total - population) > max(1e-6, 1e-10 * population):
            raise ValueError(
                f"Population mismatch on line {n}. S + I + R must stay constant and be at least 1."
            )
        if t and (sus > s[-1] + 1e-6 or rec < r[-1] - 1e-6 or (i[-1] == 0 and inf > 0)):
            warning = True
        t.append(day)
        s.append(sus)
        i.append(inf)
        r.append(rec)
    if len(t) < 2:
        raise ValueError("Supply a header and at least two data rows.")
    rate = first_derivative(elapsed, i)
    return dict(
        t=t,
        S=s,
        I=i,
        R=r,
        rate=rate,
        peak=i.index(max(i)),
        population=population,
        warning=warning,
        synthetic=synthetic,
        person_days=trapezoid(elapsed, i),
    )


if __name__ == "__main__":
    SAMPLE.write_bytes(generate_sample_sir_csv().encode("utf8"))
