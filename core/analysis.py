"""Diagnostics for closed SIR trajectories. Retain precision until presentation."""

from decimal import Decimal, ROUND_HALF_UP
from math import fsum, isfinite, sqrt, isclose
from core.numerical_methods import EulerSolver, RK4Solver
from core.sir_model import SIRModel

DEFAULT = dict(
    population=10000,
    infected=10,
    recovered=0,
    beta=0.30,
    gamma=0.10,
    duration=90,
    step=0.5,
    method="RK4",
)
STEPS = (1, 0.5, 0.25, 0.1)


def count_label(value):
    """Round ties like Intl.NumberFormat in the browser. Never use for solving."""
    return f"{Decimal(str(value)).quantize(Decimal(1), rounding=ROUND_HALF_UP):,}"


def model_for(p, refinement=1):
    """Check browser input again before allocating arrays or populating a cache."""
    if not isinstance(p, dict) or p.keys() != DEFAULT.keys():
        raise ValueError("Check that all simulation fields are present.")
    for key in DEFAULT.keys() - {"method"}:
        if type(p[key]) not in (int, float) or not -1e8 <= p[key] <= 1e8:
            raise ValueError("Enter a finite number in every field.")
    if p["method"] not in ("Euler", "RK4") or p["step"] not in STEPS:
        raise ValueError("Choose a listed solver and time step.")
    for k in ("population", "infected", "recovered", "duration"):
        if not float(p[k]).is_integer():
            raise ValueError("Population counts and duration must be whole numbers.")
    if p["population"] > 10_000_000 or not 1 <= p["duration"] <= 365:
        raise ValueError("Use up to 10 million people and 1 to 365 days.")
    if not (0 <= p["beta"] <= 1 and 0.01 <= p["gamma"] <= 1):
        raise ValueError("Use β from 0 to 1 and γ from 0.01 to 1 per day.")
    return SIRModel(
        p["population"],
        p["infected"],
        p["recovered"],
        p["beta"],
        p["gamma"],
        p["duration"],
        p["step"] / refinement,
    )


def widths(t, *series):
    if len(t) < 2 or any(len(t) != len(y) for y in series):
        raise ValueError("Supply at least two matching rows.")
    dt = [b - a for a, b in zip(t, t[1:])]
    if not all(h > 0 and isfinite(h) for h in dt):
        raise ValueError("Times must increase strictly.")
    return dt


def first_derivative(times, values):
    """Local quadratic through three points. Also valid for unequal intervals."""
    dt = widths(times, values)
    slopes = [(y1 - y0) / h for y0, y1, h in zip(values, values[1:], dt)]
    if len(slopes) == 1:
        return slopes * 2
    curvature = [
        (b - a) / (u + v) for a, b, u, v in zip(slopes, slopes[1:], dt, dt[1:])
    ]
    return [
        slopes[0] - dt[0] * curvature[0],
        *(a + h * c for a, h, c in zip(slopes, dt, curvature)),
        slopes[-1] + dt[-1] * curvature[-1],
    ]


def trapezoid(t, rates):
    dt = widths(t, rates)
    return fsum(0.5 * h * (a + b) for h, a, b in zip(dt, rates, rates[1:]))


def peak_condition(m, result):
    """Bisect beta*S(t)/N - gamma on a local linear interpolant of S."""
    if m.I0 == 0:
        return dict(status="none")
    if m.beta * m.S0 <= m.gamma * m.N or isclose(
        m.beta * m.S0, m.gamma * m.N, rel_tol=1e-14
    ):
        return dict(status="initial")
    t, s = result["times"], result["S"]

    def growth(x):
        return m.beta * x / m.N - m.gamma

    for i in range(1, len(t)):
        at_zero = isclose(m.beta * s[i] / m.N, m.gamma, rel_tol=1e-14)
        if growth(s[i]) > 0 and not at_zero:
            continue
        a, b = t[i - 1], t[i]
        left, right = a, b
        iterations = 0
        if at_zero:
            left = right
        while right - left > 1e-6:
            mid = (left + right) / 2
            s_mid = s[i - 1] + (mid - a) * (s[i] - s[i - 1]) / (b - a)
            iterations += 1
            if growth(s_mid) > 0:
                left = mid
            else:
                right = mid
        return dict(
            status="crossed",
            day=(left + right) / 2,
            bracket=[a, b],
            iterations=iterations,
            threshold=m.critical_susceptible_threshold,
        )
    return dict(status="rising")


def interpretation(m, r, status):
    """Describe the finite window without inferring an unseen turning point."""
    if status == "none":
        return f"With no one infected at the start, infection cannot spread. All {m.S0:,.0f} susceptible people stay susceptible."
    if status == "initial":
        return (
            f"The highest infected count is at the start ({m.I0:,.0f}). "
            "New infections never outpace recoveries, so there is no growth phase."
        )
    if status == "rising":
        return (
            f"Infections are still rising on day {m.duration:g}. The last estimate is {count_label(r['final_infected'])} active infections. "
            "Extend the duration to look for a peak."
        )
    desc = f"About {count_label(r['peak_infected'])} people ({100*r['peak_infected']/m.N:.1f}%) are infected at the highest sampled point on day {r['peak_day']:g}."
    return (
        desc
        + f" Once fewer than {m.critical_susceptible_threshold:,.1f} people remain susceptible, recoveries outpace new infections."
    )


def convergence(p, runs):
    """Compare at the SAME times for every row. Allowed h divide each whole day."""
    ref = RK4Solver(model_for(p, 16)).solve()["I"][::16]
    rows = []
    for factor in (1, 2, 4):
        row = {"step": p["step"] / factor}
        for solver in (EulerSolver, RK4Solver):
            sol = (
                runs[solver.name]
                if factor == 1
                else solver(model_for(p, factor)).solve()
            )
            errors = [x - y for x, y in zip(sol["I"][::factor], ref, strict=True)]
            row[solver.name] = sqrt(fsum(d * d for d in errors) / len(ref))
        rows.append(row)
    return rows


def simulate(p):
    m = model_for(p)
    runs = {s.name: s(m).solve() for s in (EulerSolver, RK4Solver)}
    r = runs[p["method"]]
    t = r["times"]
    root = peak_condition(m, r)
    rates = [m.equations.new_infection_rate(s, i) for s, i in zip(r["S"], r["I"])]
    totals = trapezoid(t, rates)
    change = first_derivative(t, r["I"])
    comp = {}
    for name, run in runs.items():
        comp[name] = dict(
            I=run["I"],
            high=run["peak_infected"],
            day=run["peak_day"],
            status=peak_condition(m, run)["status"],
            first=run["first"],
        )
    difference = [abs(a - b) for a, b in zip(runs["Euler"]["I"], runs["RK4"]["I"])]
    gap_index = difference.index(max(difference))
    return dict(
        p=p,
        t=t,
        S=r["S"],
        I=r["I"],
        R=r["R"],
        root=root,
        peak=r["peak_index"],
        drift=r["max_conservation_error"],
        theory=m.theoretical_peak_infected(),
        effective=m.effective_reproduction_number(m.S0),
        basic=m.basic_reproduction_number,
        period=m.infectious_period,
        summary=interpretation(m, r, root["status"]),
        rate=change,
        # Depletion is bounded by S(0). Quadrature on coarse grids may overshoot.
        incidence=totals,
        quadrature_overshoot=totals > r["S"][0] + 1e-10 * max(1.0, m.N),
        depletion=m.S0 - r["S"][-1],
        compare=comp,
        differences=difference,
        gap_index=gap_index,
        gap=difference[gap_index],
        gap_day=t[gap_index],
        errors=convergence(p, runs),
    )
