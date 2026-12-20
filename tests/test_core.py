"""Numerical regression tests, independent analytic checks and input bounds."""

import math
import pytest
from core.sir_model import SIRModel
from core.numerical_methods import EulerSolver, RK4Solver
from core.analysis import (
    DEFAULT,
    first_derivative,
    model_for,
    peak_condition,
    simulate,
    trapezoid,
)


def test_valid_initialization_and_r0():
    model = SIRModel(
        10000, 10, 0, beta=0.35, gamma=0.10, duration_days=60, step_size=0.1
    )
    assert model.S0 == 9990.0
    assert pytest.approx(model.basic_reproduction_number, rel=1e-6) == 3.5
    dS, dI, dR = model.equations.derivatives(0, 9990, 10, 0)
    assert pytest.approx(dS + dI + dR, abs=1e-12) == 0.0


@pytest.mark.parametrize("solver", [EulerSolver, RK4Solver])
@pytest.mark.parametrize("h", [1, 0.5, 0.25, 0.1, 0.3])
def test_conservation_and_endpoint(solver, h):
    m = SIRModel(10000, 10, 120, beta=0.35, duration_days=67.25, step_size=h)
    r = solver(m).solve()
    assert [r[k][0] for k in "SIR"] == [9870, 10, 120]
    assert r["times"][-1] == 67.25
    assert r["max_conservation_error"] < 1e-8
    assert all(0 < b - a <= h + 1e-12 for a, b in zip(r["times"], r["times"][1:]))
    assert all(
        min(s, i, recovered) >= 0 and abs(s + i + recovered - 10000) < 1e-8
        for s, i, recovered in zip(r["S"], r["I"], r["R"])
    )


@pytest.mark.parametrize(
    "change",
    [
        dict(population=0),
        dict(population=-1),
        dict(population=10_000_001),
        dict(infected=10001),
        dict(infected=-1),
        dict(infected=1.5),
        dict(recovered=-1),
        dict(recovered=9991),
        dict(gamma=0),
        dict(beta=-0.1),
        dict(beta=float("nan")),
        dict(gamma=float("inf")),
        dict(step=0),
        dict(step=0.001),
        dict(duration=0),
        dict(duration=366),
        dict(method="other"),
        dict(step=True),
        dict(other=3),
    ],
)
def test_invalid_parameters(change):
    with pytest.raises(ValueError):
        model_for(DEFAULT | change)


def test_numerical_safeguards():
    for bad in (
        dict(beta=1, step_size=2),
        dict(step_size=1e-10),
        dict(duration_days=1, step_size=2),
    ):
        with pytest.raises(ValueError):
            SIRModel(100, 1, **bad)


def test_manual_first_steps():
    r = simulate(DEFAULT)
    e, k = [r["compare"][name]["first"] for name in ("Euler", "RK4")]
    assert e["next_state"]["I"] == pytest.approx(10.9985)
    slopes = [k[f"stage_{a}"][f"k{a}_I"] for a in range(1, 5)]
    assert slopes == pytest.approx([1.997, 2.09646423, 2.10141763, 2.20630377])
    assert k["next_state"]["I"] == pytest.approx(11.04992229)


def test_against_exact_exponential_recovery():
    # beta=0 gives dI/dt = -gamma I. Euler has a known discrete solution too.
    m = SIRModel(120, 100, 10, beta=0, gamma=0.2, duration_days=10, step_size=0.1)
    assert EulerSolver(m).solve()["I"][-1] == pytest.approx(100 * 0.98**100)
    assert RK4Solver(m).solve()["I"][-1] == pytest.approx(100 * math.exp(-2), abs=1e-7)
    assert m.theoretical_peak_infected() == 100


@pytest.mark.parametrize(
    "change,status",
    [
        (dict(infected=0), "none"),
        (dict(duration=4), "rising"),
        (dict(beta=0), "initial"),
        (dict(recovered=9000), "initial"),
        (dict(population=100, infected=50, beta=0.2, gamma=0.1), "initial"),
        (dict(infected=10000), "initial"),
        ({}, "crossed"),
    ],
)
def test_peak_cases(change, status):
    r = simulate(DEFAULT | change)
    assert r["root"]["status"] == status
    if status == "none":
        assert r["incidence"] == r["gap"] == 0 and not any(r["I"])
    if status == "rising":
        assert "still rising" in r["summary"]
        assert r["peak"] == len(r["t"]) - 1
    if status == "initial":
        assert r["peak"] == 0
    if status == "crossed":
        assert r["root"]["day"] == pytest.approx(38.358, abs=0.001)
        assert r["t"][r["peak"]] == 38.5
        assert abs(r["theory"] - max(r["I"])) < 0.3
        assert abs(r["depletion"] - r["incidence"]) < 0.02


def test_bisection_endpoint_and_interpolation():
    m = SIRModel(100, 10, beta=0.2, gamma=0.1)
    assert peak_condition(m, dict(times=[0, 2], S=[90, 50]))["day"] == 2
    assert peak_condition(m, dict(times=[0, 2], S=[90, 10]))["day"] == pytest.approx(
        1, abs=1e-6
    )


def test_error_orders_on_identical_times():
    r = simulate(DEFAULT)
    a, b, c = r["errors"]
    assert [v["step"] for v in (a, b, c)] == [0.5, 0.25, 0.125]
    for left, right in [(a, b), (b, c)]:
        assert left["Euler"] / right["Euler"] == pytest.approx(2, rel=0.05)
        assert left["RK4"] / right["RK4"] == pytest.approx(16, rel=0.05)
    assert r["gap"] == pytest.approx(225.188, abs=0.001)
    assert r["gap_day"] == 29.5


@pytest.mark.parametrize(
    "overrides", [{}, {"infected": 0}, {"method": "Euler", "step": 0.1}]
)
def test_gap_series_matches_displayed_times(overrides):
    r = simulate(DEFAULT | overrides)
    e, k = r["compare"]["Euler"], r["compare"]["RK4"]
    assert len(r["differences"]) == len(r["t"])
    assert r["differences"] == [abs(a - b) for a, b in zip(e["I"], k["I"], strict=True)]
    assert r["gap_index"] == r["differences"].index(max(r["differences"]))
    assert r["gap_day"] == r["t"][r["gap_index"]]


def test_calculus_nonuniform_grid():
    t = [0, 0.1, 1.2, 2, 4]
    assert first_derivative(t, [x * x - 3 * x + 1 for x in t]) == pytest.approx(
        [2 * x - 3 for x in t]
    )
    assert first_derivative([1, 3], [7, 4]) == [-1.5, -1.5]
    assert trapezoid(t, [3 * x + 1 for x in t]) == pytest.approx(28)
    for f in [first_derivative, trapezoid]:
        with pytest.raises(ValueError):
            f([0, 0], [0, 3])
        with pytest.raises(ValueError):
            f([0, 1], [1])


def test_independent_default_and_monotone_groups():
    # Reference values from a separate two-equation DOP853 run.
    run = simulate(DEFAULT)
    for index, expected in [(77, 3007.678), (180, 92.525)]:
        assert run["I"][index] == pytest.approx(expected, abs=0.01)
    for cls in (EulerSolver, RK4Solver):
        sol = cls(model_for(DEFAULT)).solve()
        assert all(a >= b for a, b in zip(sol["S"], sol["S"][1:]))
        assert all(a <= b for a, b in zip(sol["R"], sol["R"][1:]))
    critical = DEFAULT["gamma"] * DEFAULT["population"] / DEFAULT["beta"]
    invariant = [i + s - critical * math.log(s) for i, s in zip(run["I"], run["S"])]
    assert max(invariant) - min(invariant) < 0.002


def test_coarse_quadrature_can_overshoot_initial_susceptibles():
    run = simulate(
        DEFAULT
        | dict(population=100, infected=99, beta=1, gamma=0.01, step=1, duration=30)
    )
    assert run["incidence"] > run["S"][0]
    assert run["quadrature_overshoot"] and 0 <= run["depletion"] <= 1
    assert not simulate(DEFAULT)["quadrature_overshoot"]


def test_invalid_intermediate_state_and_empty_susceptible_pool():
    model = model_for(DEFAULT)
    with pytest.raises(ValueError):
        model.equations.derivatives(1, math.nan, 1, 2)
    run = simulate(DEFAULT | dict(population=10, infected=8, recovered=2))
    assert run["depletion"] == run["incidence"] == 0
    assert run["root"]["status"] == "initial"
    assert run["I"][-1] == pytest.approx(8 * math.exp(-9), rel=1e-6)
