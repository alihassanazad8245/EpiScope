# S, I and R follow standard mathematical notation.
# ruff: noqa: E741
"""Manual Forward Euler (Lab 11) and classical Runge-Kutta (Lab 12)."""

import math
from typing import Any, Dict
from core.sir_model import SIREquations, SIRModel


class _Solver:
    def __init__(self, model: SIRModel):
        self.model = model

    def solve(self):
        """Use a common grid, including a possibly shorter last step."""
        m = self.model
        state = (m.S0, m.I0, m.R0_initial)
        times, states = [0.0], [state]
        count = math.ceil(m.duration / m.h)
        first = None
        for i in range(1, count + 1):
            end = min(m.duration, i * m.h)
            # Exact decimal day labels for reciprocal-integer steps such as 0.1.
            if m.h >= 1e-6 and (1.0 / m.h).is_integer():
                end = min(m.duration, i / round(1.0 / m.h))
            if i == count or math.isclose(end, m.duration, rel_tol=1e-14):
                end = m.duration
            h = end - times[-1]
            step = self.compute_single_step(m.equations, times[-1], *state, h)
            if i == 1:
                first = step
            state = tuple(step["next_state"][key] for key in "SIR")
            if min(state) < 0 or not math.isclose(sum(state), m.N, rel_tol=1e-9):
                raise ValueError(
                    "Invalid numerical step. Reduce the time step and try again."
                )
            states.append(state)
            times.append(end)
            if end == m.duration:
                break
        s, infected, r = map(list, zip(*states))
        peak = max(range(len(times)), key=infected.__getitem__)
        return {
            "method": self.name,
            "times": times,
            "S": s,
            "I": infected,
            "R": r,
            "first": first,
            "peak_index": peak,
            "peak_day": times[peak],
            "peak_infected": infected[peak],
            "final_infected": infected[-1],
            "final_recovered": r[-1],
            "final_susceptible": s[-1],
            "max_conservation_error": max(abs(sum(row) - m.N) for row in states),
        }


class EulerSolver(_Solver):
    name = "Euler"

    @staticmethod
    def compute_single_step(equations, t, S, I, R, h):
        f_S, f_I, f_R = equations.derivatives(t, S, I, R)
        return {
            "h": h,
            "slope_I": f_I,
            "next_state": {
                "t": t + h,
                "S": S + h * f_S,
                "I": I + h * f_I,
                "R": R + h * f_R,
            },
        }


class RK4Solver(_Solver):
    name = "RK4"

    @staticmethod
    def compute_single_step(
        equations: SIREquations, t: float, S: float, I: float, R: float, h: float
    ) -> Dict[str, Any]:
        """Calculates one RK4 step exposing intermediate slopes k1, k2, k3, k4."""
        # Stage 1: slope at start of step
        k1_S, k1_I, k1_R = equations.derivatives(t, S, I, R)

        # Stage 2: midpoint slope using k1
        t_mid = t + 0.5 * h
        S_mid1 = S + 0.5 * h * k1_S
        I_mid1 = I + 0.5 * h * k1_I
        R_mid1 = R + 0.5 * h * k1_R
        k2_S, k2_I, k2_R = equations.derivatives(t_mid, S_mid1, I_mid1, R_mid1)

        # Stage 3: refined midpoint slope using k2
        S_mid2 = S + 0.5 * h * k2_S
        I_mid2 = I + 0.5 * h * k2_I
        R_mid2 = R + 0.5 * h * k2_R
        k3_S, k3_I, k3_R = equations.derivatives(t_mid, S_mid2, I_mid2, R_mid2)

        # Stage 4: end-of-step slope using k3
        t_end = t + h
        S_end = S + h * k3_S
        I_end = I + h * k3_I
        R_end = R + h * k3_R
        k4_S, k4_I, k4_R = equations.derivatives(t_end, S_end, I_end, R_end)

        # Weighted average slope: (k1 + 2*k2 + 2*k3 + k4) / 6
        slope_S = (k1_S + 2.0 * k2_S + 2.0 * k3_S + k4_S) / 6.0
        slope_I = (k1_I + 2.0 * k2_I + 2.0 * k3_I + k4_I) / 6.0
        slope_R = (k1_R + 2.0 * k2_R + 2.0 * k3_R + k4_R) / 6.0

        S_next = S + h * slope_S
        I_next = I + h * slope_I
        R_next = R + h * slope_R
        t_next = t + h

        cons_err = abs((S_next + I_next + R_next) - equations.N)

        return {
            "t": t,
            "S": S,
            "I": I,
            "R": R,
            "h": h,
            "stage_1": {"k1_S": k1_S, "k1_I": k1_I, "k1_R": k1_R},
            "stage_2": {
                "t_eval": t_mid,
                "S_eval": S_mid1,
                "I_eval": I_mid1,
                "R_eval": R_mid1,
                "k2_S": k2_S,
                "k2_I": k2_I,
                "k2_R": k2_R,
            },
            "stage_3": {
                "t_eval": t_mid,
                "S_eval": S_mid2,
                "I_eval": I_mid2,
                "R_eval": R_mid2,
                "k3_S": k3_S,
                "k3_I": k3_I,
                "k3_R": k3_R,
            },
            "stage_4": {
                "t_eval": t_end,
                "S_eval": S_end,
                "I_eval": I_end,
                "R_eval": R_end,
                "k4_S": k4_S,
                "k4_I": k4_I,
                "k4_R": k4_R,
            },
            "weighted_slope": {
                "slope_S": slope_S,
                "slope_I": slope_I,
                "slope_R": slope_R,
            },
            "next_state": {"t": t_next, "S": S_next, "I": I_next, "R": R_next},
            "conservation_error": cons_err,
        }
