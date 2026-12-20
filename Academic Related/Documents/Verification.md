# EpiScope verification record

The [selection sheet](Numerical_Analysis_Application_Based_Project_Selection_Sheet.docx) asks for a simplified closed population with S, I and R over time and a comparison of numerical solutions. The [proposal](EpiScope-NA%20Project-Proposal.docx) leaves some library and ownership choices open. The final report uses the headings in the [format reference](Project%20Report%20Refrence.docx) and the course identity in the proposal.

## Evidence by requirement

| Requirement | Where to inspect it |
| --- | --- |
| Closed population | [Equations and starting values](../../core/sir_model.py). Both solvers transfer the same incidence and recovery fluxes between groups. |
| Hand-written methods | [Euler and RK4](../../core/numerical_methods.py). The common loop checks nonnegativity and the population sum. Separate single-step functions expose the slope calculations. |
| Numerical comparison | [Analysis](../../core/analysis.py) and [default curves](../Presentation/Euler-and-RK4.png). Time grids are nested so all RMSE rows use exactly 181 original evaluation times. |
| Applied methods | Linear interpolation and bisection on the growth threshold, finite differences for net I change and trapezoids for incidence or infected person-days. |
| Practical demonstration | [Roman Urdu walkthrough](../Demonstration/DEMO.md), [viva preparation](../Demonstration/VIVA.md) and [group sheet](../Presentation/Project%2013.md). |
| Software and data | [App](../../app.py), [CSV](../../data/dataset_generator.py), [PDF](../../core/report_generator.py) and [tests](../../tests/). |

## Independent checks

For the default model, a separate audit solved just S and I, with `S′ = −0.00003 SI` and `I′ = 0.00003 SI − 0.1I`. The setup below can be run from the project root if SciPy is installed in a separate verification environment. SciPy 1.18.1 was used for this check. The application has no SciPy dependency.

```python
from math import fsum, sqrt
from scipy.integrate import solve_ivp
from core.analysis import DEFAULT, simulate

r = simulate(DEFAULT)
def field(t, state):
    s, i = state
    return -0.00003*s*i, 0.00003*s*i - 0.1*i

def crossing(t, state):
    return state[0] - 10000/3

other = solve_ivp(field, (0, 90), [9990., 10.], method="DOP853",
                  atol=1e-12, rtol=1e-12, events=crossing, t_eval=r["t"])
assert other.success
print(other.t_events[0], other.y_events[0])
for method, series in r["compare"].items():
    delta = [a-b for a, b in zip(series["I"], other.y[1], strict=True)]
    print(method, sqrt(fsum(x*x for x in delta)/len(delta)))
```

| Default diagnostic | Result |
| --- | ---: |
| Event time from DOP853 | 38.35530767 days |
| Active count at the event | 3,007.96070555 |
| Peak from the continuous first integral | 3,007.96070555 |
| RK4 interpolation and bisection, h = 0.5 | 38.35761881 days |
| Euler RMSE against DOP853 | 98.27090184 people |
| RK4 RMSE against DOP853 | 0.00128210 people |
| Maximum RK4 population drift | 7.28 × 10⁻¹² people |
| Maximum Euler population drift | 9.09 × 10⁻¹² people |

The in-app reference is RK4 with h/16. It gives RMSE 98.27090182 and 0.00128208. Neither reference is exact. With β = 0 the exact solution is I(t) = I(0) exp(−γt). The test uses I(0) = 100, γ = 0.2, h = 0.1 and T = 10. Euler follows 100 × 0.98¹⁰⁰, while the RK4 result is within 10⁻⁷ of 100 exp(−2).

## Findings resolved

- With N = 100, I(0) = 99, R(0) = 0, β = 1, γ = 0.01, T = 30 and h = 1, RK4 trapezoids estimate 1.09709 new infections. Only one person starts susceptible. The app and PDF now report the bounded drop in S first, show the independent quadrature and flag its overshoot. The raw integral is preserved for teaching.
- For a literal gap from day 1 to 1.000001, binary subtraction previously fell just short of the allowed minimum. Decimal input checks and elapsed times make the boundary consistent. The parser accepts different line endings, checks finiteness, and rejects duplicates, missing cells and population mismatches.
- The browser could round an invalid draft rate when a user changed tabs. Drafts now keep the typed numeric value and prevent submission when invalid. A browser test exercises β = 0.555, switching pages, correcting it and rerunning.
- Whole counts at exact halves could round differently in the PDF and browser. PDF summary counts use the same half-up convention. Internal calculations retain precision. Non-finite intermediate values are explicitly rejected.
- Updated the obsolete folder references and ignore rules. Only one public screenshot from Academic Related is allowlisted. Treat the original roster, proposal and reports as private coursework.

## Run checks again

From the project root in an environment with `requirements-dev.txt` installed, run `python -B -m pytest -p no:cacheprovider -q`. The 75 tests passed on Windows with Python 3.12.13 and 3.14.5. Ruff checks passed. A clean Python 3.12 environment installed the two pinned runtime requirements and passed the dependency check.

The [browser workflow](../../tests/browser.cjs) ran against a local Streamlit server using desktop Chrome. It included themes, playback, keyboard and table navigation, parameter bounds, default and changed runs, a zero-infection run, the comparison slider, the coarse integral warning, valid and invalid CSV imports, clearing, pagination, PDF and CSV downloads and viewport widths from 320 to 1,440 pixels. The two-page PDF was also rendered and reviewed. Screenshots were captured from the application.

These checks do not establish clinical validity. No hospital model, fitting of real cases, additional disease compartments or chatbot is included. Physical phones, macOS, Linux, Safari, production load and hosted deployment have not been tested. Group project uniqueness and instructor approval are administrative checks outside the application.
