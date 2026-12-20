# EpiScope

**How many people are infectious at the same time, and when does that number start falling?**

EpiScope is a Streamlit application for exploring this question in a closed population. Enter three starting counts, set transmission and recovery rates, and compare two hand-written numerical solutions of the same SIR equations. The default example opens with a completed 90-day run. No CSV, API key, account or network data source is required.

![EpiScope with 10,000 people and the infected curve peaking near day 38.5](Academic%20Related/Presentation/Simulator-light.png)

## Run locally

Use Python 3.12 or 3.14. Open a terminal in the folder containing `app.py`.

**Windows PowerShell**

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -B -m streamlit run app.py --server.address 127.0.0.1 --server.port 8502
```

After installation, double-click **Start EpiScope.cmd** to start another session when the server is stopped. It checks `.venv` before using Python on PATH.

**macOS or Linux**

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -B -m streamlit run app.py --server.address 127.0.0.1 --server.port 8502
```

Open [the local simulator](http://127.0.0.1:8502/). Stop the server with Ctrl+C. If that port is busy, pick another port in the command and use the URL printed by Streamlit.

## A first experiment

1. In **Simulator**, press **Reset**. The example starts with 10 people infected and 0 recovered out of 10,000. EpiScope calculates 9,990 susceptible. On smaller screens first open **Edit parameters**.
2. Move the time slider or press play. Blue shows susceptible people, red shows active infections and green shows recoveries. **Percent** changes units. **Table → Peak row** locates the highest sampled infected count.
3. Change only β from 0.30 to 0.18 and press **Run simulation**. The highest recorded value falls and moves later. The controls are editable drafts until a run succeeds.
4. Reset and open **Numerical analysis**. Select **Gap only**, compare the two estimates on the same day and inspect the first update below the graph. **Step-size error** compares each method with a finer solution. **Peak & incidence** distinguishes active infections from all new infections during the run.
5. **Export results** downloads a two-page PDF or full-precision simulation CSV. Both describe the last completed simulation. **Data & reports** analyzes a separate CSV.

| Experiment | Highest sampled I | Day | Active at day 90 |
| --- | ---: | ---: | ---: |
| RK4, β = 0.30 | 3,007.68 | 38.5 | 92.52 |
| Euler, β = 0.30 | 3,066.52 | 39.5 | 91.56 |
| RK4, β = 0.18 | 1,184.51 | 80.5 | 1,082.02 |

All three use γ = 0.10 per day and a half-day step. The lower transmission example has more people still infected on day 90 because its peak occurs much later. A smaller peak need not imply a smaller count on every day.

## Model and inputs

Each person belongs to one group. Susceptible people can become infected. Infected people can transmit the infection until they recover. Recovered people remain immune. The total stays fixed.

$$
\frac{dS}{dt}=-\beta\frac{SI}{N},\qquad
\frac{dI}{dt}=\beta\frac{SI}{N}-\gamma I,\qquad
\frac{dR}{dt}=\gamma I
$$

| Control | Meaning | Accepted values | Default |
| --- | --- | --- | ---: |
| Population N | All three groups combined | 1–10,000,000 | 10,000 |
| Initial infected and recovered | Starting counts | Whole, nonnegative, sum at most N | 10 and 0 |
| β | Transmission coefficient per day | 0–1 | 0.30 |
| γ | Recovery rate per day, mean infectious time 1/γ | 0.01–1 | 0.10 |
| Duration | Last day to include | 1–365 whole days | 90 |
| Step h | Days between computed samples | 1, 0.5, 0.25, 0.1 | 0.5 |
| Solver | Method displayed in the simulator | Euler or RK4 | RK4 |

`S(0) = N − I(0) − R(0)`. For 500 people with 5 infected and 15 recovered, S starts at 480. The default population is a teaching example in which 100 people represent 1%. The model uses continuous counts. It keeps full precision during calculation and rounds displayed values independently.

## How the numerical checks work

| Calculation | Interpretation |
| --- | --- |
| Forward Euler and classical RK4 | Euler advances all three groups using the starting slope. RK4 combines four vector slopes with weights 1, 2, 2, 1 divided by 6. Both implementations are in [numerical_methods.py](core/numerical_methods.py). |
| Same-day gap | Absolute difference between infected counts at the same time. At day 29.5 the default gap reaches 225.19 people. It does not measure either solver’s error on its own. |
| Step refinement | Root mean square error in I for h, h/2 and h/4 relative to RK4 at h/16. Every row uses the original sample times, including day zero. The reference is approximate. |
| Interpolation and bisection | For positive I, growth changes sign at S = γN/β. When there is a crossing, bisect a linear segment of S. The default estimate is day 38.358. The largest grid sample occurs at day 38.5. |
| Finite differences | Estimate the net change of active infections in people per day. Endpoints use one-sided estimates. Two rows give one common secant slope. |
| New infections | S(0) − S(T) excludes the initially infected. A trapezoidal integral of βSI/N provides a separate check. Coarse sampling can overestimate the integral. |
| Conservation | Track the largest absolute deviation of S + I + R from N. A small deviation alone cannot establish accuracy. |

The [analysis module](core/analysis.py) handles no initial infection, no growth phase and a window ending before a peak. Extend the duration for a rising curve. The label **Pending** means the peak has not been observed in this window.

## CSV data

Select **Load sample** for the [synthetic example](data/sample_sir_observations.csv) or **Choose CSV** for your own aggregate observations. The sample has 61 daily rows from a separate RK4 simulation with 25 initially infected, β = 0.32 and γ = 0.10. Its highest sampled count is 3,247 on day 31. Recreate it with `python -m data.dataset_generator` in the environment. This rewrites just the bundled example.

```csv
day,susceptible,infected,recovered
0,990,10,0
1,987,12,1
2.5,981,15,4
```

- Use four columns in this order, UTF-8, comma separators and 2–10,000 complete rows up to 1,000,000 bytes. Leading metadata lines can start with `#`.
- Values must be finite and between 0 and 10 billion. Days must increase by at least 0.000001. Population totals must be at least one and constant within `max(0.000001, 1e-10 × N)`.
- Supply active infected counts at each time. Daily new cases or cumulative reports alone cannot supply these compartments. Rising S, falling R or a return of I after zero trigger a compatibility warning.
- Uploaded records are processed in server session memory. Use **Clear** to remove the analysis. The file never changes the simulation or estimates β and γ. Use aggregate, non-identifying data only.
- Trapezoids under the uploaded **I** curve measure infected **person-days**. One person infected for two days contributes two person-days. Unequal spacing is supported. Short noisy intervals can distort slope estimates.
- **Processed CSV** adds `net_infected_change_per_day`. Remove that column before reimport. The four-column simulation export can be uploaded directly.

## Repository map

| Location | Purpose |
| --- | --- |
| [app.py](app.py) | Streamlit entry point, session events and bounded simulation cache |
| [core](core/) | SIR model, solvers, numerical analysis and in-memory ReportLab PDF |
| [assets](assets/) | JavaScript and SVG charts, responsive CSS, local fonts and icons |
| [data](data/) | CSV validation, export, sample generation and the example file |
| [tests](tests/) | Python regression tests and optional Chrome workflow |
| [.streamlit](.streamlit/) | Theme and local server defaults |
| `Academic Related/` | Local course submission. Only the interface screenshot used above is intended for the public repository. |

## Verification and deployment

Install `requirements-dev.txt` in the same environment and run `python -B -m pytest -p no:cacheprovider -q`. On Windows substitute `.\.venv\Scripts\python.exe` for `python` if the environment is inactive. The tests cover numerical results, model boundaries, conservation, exported data and PDF content.

The optional end-to-end test requires a running local server, Chrome, Node.js and Playwright. Use `npm install --no-save --package-lock=false playwright` followed by `node tests/browser.cjs`. Set `EPISCOPE_URL` if the server uses a different address. Node.js is only needed for this test.

For a public repository, use the folder containing `app.py` as the root. Review staged paths before publishing. Keep the private coursework and enrollment details local. Dragging an entire folder into a web upload may bypass ignore rules. Keep both asset licenses and the sample CSV. On [Streamlit Community Cloud](https://docs.streamlit.io/deploy/streamlit-community-cloud/deploy-your-app/deploy), select the repository and `app.py` with Python 3.12. No application secrets are needed.

## Scope and acknowledgements

EpiScope was developed for Numerical Analysis Lab, Project 13, at Bahria University Karachi Campus. The [classical epidemic model](https://doi.org/10.1098/rspa.1927.0118) assumes a fixed population, homogeneous mixing, constant rates and lasting immunity. The application excludes births, deaths, migration, hospitalization and changing interventions. It supports numerical experiments and cannot predict clinical outcomes.

The interface uses a [Streamlit component](https://docs.streamlit.io/develop/api-reference/custom-components/st.components.v2.component), locally bundled [Inter](assets/Inter-LICENSE.txt) and [Lucide](assets/Lucide-LICENSE.txt) assets. Runtime dependencies are pinned in [requirements.txt](requirements.txt).
