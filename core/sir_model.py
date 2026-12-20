# S, I and R follow standard mathematical notation.
# ruff: noqa: E741
"""
EpiScope - Classical Closed-Population SIR Epidemic Model
Implements the Kermack-McKendrick compartmental differential system:
    dS/dt = - (beta * S * I) / N
    dI/dt =   (beta * S * I) / N - gamma * I
    dR/dt =   gamma * I

Conservation Law:
    S(t) + I(t) + R(t) = N for all t >= 0
"""

from typing import Tuple, List
import math


class SIREquations:
    """Evaluates continuous derivative vector field (dS/dt, dI/dt, dR/dt)."""

    def __init__(self, beta: float, gamma: float, N: float):
        if not all(math.isfinite(v) for v in (N, beta, gamma)):
            raise ValueError("Population and rates must be finite.")
        if N <= 0:
            raise ValueError(f"Total population N must be positive, got {N}")
        if beta < 0:
            raise ValueError(f"Transmission rate beta cannot be negative, got {beta}")
        if gamma <= 0:
            raise ValueError(f"Recovery rate gamma must be positive, got {gamma}")

        self.beta = float(beta)
        self.gamma = float(gamma)
        self.N = float(N)

    def derivatives(
        self, t: float, S: float, I: float, R: float
    ) -> Tuple[float, float, float]:
        """
        Calculates instantaneous rates of change.
        Reject invalid stages instead of clipping the vector field.
        """
        if not all(math.isfinite(v) for v in (S, I, R)):
            raise ValueError("Intermediate counts must be finite.")
        if min(S, I, R) < 0:
            raise ValueError("Negative intermediate population. Reduce the step size.")
        infection_flux = self.new_infection_rate(S, I)
        recovery_flux = self.gamma * I

        dS_dt = -infection_flux
        dI_dt = infection_flux - recovery_flux
        dR_dt = recovery_flux

        return dS_dt, dI_dt, dR_dt

    def new_infection_rate(self, S: float, I: float) -> float:
        """Returns instantaneous incidence rate (beta * S * I) / N (new infections per day)."""
        return (self.beta * S * I) / self.N


class SIRModel:
    """Encapsulates SIR parameters, initial conditions, assumptions, and analytical quantities."""

    ASSUMPTIONS: List[str] = [
        "Closed population: no migration, births or deaths during the simulation.",
        "Homogeneous mixing: every susceptible person has equal contact probability with infected individuals.",
        "Constant rates: transmission rate (beta) and recovery rate (gamma) stay fixed throughout the run.",
        "Permanent immunity: recovered individuals remain in R and cannot be reinfected.",
        "Educational mathematical model: estimates idealized dynamics, not clinical forecasts.",
    ]

    def __init__(
        self,
        total_population: float,
        initial_infected: float,
        initial_recovered: float = 0.0,
        beta: float = 0.30,
        gamma: float = 0.10,
        duration_days: float = 90.0,
        step_size: float = 0.5,
    ):
        if not math.isfinite(total_population) or total_population <= 0:
            raise ValueError("Total population must be a positive finite number.")
        if not math.isfinite(initial_infected) or initial_infected < 0:
            raise ValueError("Initial infected count cannot be negative.")
        if not math.isfinite(initial_recovered) or initial_recovered < 0:
            raise ValueError("Initial recovered count cannot be negative.")
        if initial_infected + initial_recovered > total_population:
            raise ValueError(
                "Initial infected plus recovered cannot exceed total population."
            )
        if not math.isfinite(beta) or beta < 0:
            raise ValueError("Transmission rate (beta) cannot be negative.")
        if not math.isfinite(gamma) or gamma <= 0:
            raise ValueError("Recovery rate (gamma) must be strictly positive.")
        if not math.isfinite(duration_days) or duration_days <= 0:
            raise ValueError("Simulation duration must be greater than zero.")
        if not math.isfinite(step_size) or step_size <= 0:
            raise ValueError("Time step size (h) must be strictly positive.")
        if step_size > duration_days:
            raise ValueError("Time step size (h) cannot exceed simulation duration.")

        if duration_days / step_size > 100_000:
            raise ValueError(
                "Too many time steps. Shorten the duration or increase the step."
            )
        if max(beta, gamma) * step_size > 1:
            raise ValueError("Reduce the step size so that h × max(β, γ) is at most 1.")

        self.N = float(total_population)
        self.I0 = float(initial_infected)
        self.R0_initial = float(initial_recovered)
        self.S0 = self.N - self.I0 - self.R0_initial
        self.beta = float(beta)
        self.gamma = float(gamma)
        self.duration = float(duration_days)
        self.h = float(step_size)

        self.equations = SIREquations(self.beta, self.gamma, self.N)

    @property
    def basic_reproduction_number(self) -> float:
        """R_0 = beta / gamma: expected secondary cases caused by one infected person in a naive population."""
        return self.beta / self.gamma

    @property
    def infectious_period(self) -> float:
        """Average infectious duration in days: 1 / gamma."""
        return 1.0 / self.gamma

    @property
    def herd_immunity_threshold(self) -> float:
        """Minimum immune fraction required to stop exponential growth: 1 - 1 / R_0."""
        r0 = self.basic_reproduction_number
        return max(0.0, 1.0 - (1.0 / r0)) if r0 > 1.0 else 0.0

    @property
    def critical_susceptible_threshold(self) -> float:
        """S_c = (gamma * N) / beta: peak active cases occur when S(t) reaches this value."""
        return self.N / self.basic_reproduction_number if self.beta else math.inf

    def theoretical_peak_infected(self) -> float:
        """
        Continuous maximum over the full outbreak from the SIR first integral:
        I_max = N - R0_init - S_c * (1 + ln(S0 / S_c)) when S0 > S_c and I0 > 0.
        """
        if self.I0 == 0:
            return 0.0
        sc = self.critical_susceptible_threshold
        if self.S0 <= sc or self.basic_reproduction_number <= 1.0:
            return self.I0

        # Avoid subtracting population-sized numbers near the threshold.
        excess = (self.S0 - sc) / sc
        i_max = self.I0 + sc * (excess - math.log1p(excess))
        return max(self.I0, min(self.N, i_max))

    def effective_reproduction_number(self, S_current: float) -> float:
        """R_t = R_0 * (S_current / N)."""
        return self.basic_reproduction_number * (max(0.0, S_current) / self.N)
