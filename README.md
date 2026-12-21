<h1 align="center">
  <img src="assets/logo.svg" width="60" height="60" alt=""><br>
  EpiScope
</h1>

<p align="center">
  <strong>When will infections peak in a closed population?</strong><br>
  Follow an outbreak day by day and compare Euler and Runge–Kutta on the same SIR model.
</p>

<p align="center">
  <a href="https://episcope.streamlit.app/?watch=presentation"><strong>▶ Watch the full project presentation</strong></a> &nbsp; 2:47 · English captions<br>
  <a href="https://episcope.streamlit.app/">Open the simulator</a> &nbsp;·&nbsp;
  <a href="Academic%20Related/Presentation/EpiScope-Project-Presentation.mp4?raw=true">Download the MP4 (75 MiB)</a>
</p>

<p align="center">
  <a href="#quick-start"><strong>Quick start</strong></a> &nbsp;·&nbsp;
  <a href="#a-90-day-experiment">Try an experiment</a> &nbsp;·&nbsp;
  <a href="#numerical-methods">Numerical methods</a> &nbsp;·&nbsp;
  <a href="#data-and-reports">Data and reports</a> &nbsp;·&nbsp;
  <a href="#development">Development</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="Academic%20Related/Presentation/Simulator-dark.png">
    <img src="Academic%20Related/Presentation/Simulator-light.png" width="100%" alt="EpiScope simulator showing susceptible, infected and recovered curves for 10,000 people, with 3,008 active infections at the highest sample on day 38.5.">
  </picture>
</p>

<p align="center">
  <strong>Default simulation</strong> &nbsp;·&nbsp; 10,000 people &nbsp;·&nbsp; 90 days &nbsp;·&nbsp; 181 samples<br>
  <a href="Academic%20Related/Presentation/Simulator-light.png">Light view</a> &nbsp;·&nbsp;
  <a href="Academic%20Related/Presentation/Simulator-dark.png">Dark view</a>
</p>

## Quick start

EpiScope opens with a completed simulation. Press **Play** to follow the curves, drag the time slider to inspect a day, or switch from **People** to **Percent**. You can start without a dataset, account or API key.

To watch the walkthrough inside the app, select **Model guide → Watch the project presentation**. If your browser pauses the video, press **Play** in the player. Close the player to return to your simulation.

Use **Python 3.12 or 3.14** and open a terminal in the folder containing [`app.py`](app.py).

<details open>
<summary><strong>Windows · PowerShell</strong></summary>

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -B -m streamlit run app.py --server.address 127.0.0.1 --server.port 8502
```

After the first setup, double-click [`Start EpiScope.cmd`](Start%20EpiScope.cmd) whenever the server is stopped.

</details>

<details>
<summary><strong>macOS and Linux · Terminal</strong></summary>

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -B -m streamlit run app.py --server.address 127.0.0.1 --server.port 8502
```

</details>

Open **[EpiScope on localhost](http://127.0.0.1:8502/)**. Press `Ctrl+C` in the terminal to stop the server. If port 8502 is busy, choose another port and open the address Streamlit prints.

## A 90-day experiment

**Can a smaller peak leave more people infected on day 90?** Change just the transmission rate to find out.

1. In **Simulator**, select **Reset**. The run starts with 9,990 susceptible people, 10 infected and 0 recovered. On a small screen, open **Edit parameters** first.
2. Select **Table → Peak row**. The highest sampled count is 3,007.68 on day 38.5. The dashboard rounds that to 3,008.
3. Change **Transmission rate (β)** from **0.30** to **0.18** and select **Run simulation**. Keep RK4, the half-day step and the recovery rate of 0.10 per day.

| Transmission rate | Highest sampled I | Day of maximum | Active on day 90 |
| :--- | ---: | ---: | ---: |
| β = 0.30 | 3,007.68 | 38.5 | 92.52 |
| β = 0.18 | 1,184.51 | 80.5 | 1,082.02 |

The lower transmission rate moves the peak **42 days later**. By day 90, the first outbreak has been declining for more than seven weeks. The second has been declining for less than ten days.

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="Academic%20Related/Presentation/Simulation-table.png"><img src="Academic%20Related/Presentation/Simulation-table.png" width="100%" alt="The highlighted day 38.5 row shows 3,007.68 active infections and a total population of 10,000."></a>
      <br><strong>Find the highest sample</strong><br>
      Inspect the counts on either side of the peak.
    </td>
    <td width="50%" valign="top">
      <a href="Academic%20Related/Presentation/Reduced-transmission.png"><img src="Academic%20Related/Presentation/Reduced-transmission.png" width="100%" alt="With transmission at 0.18 per day, the infected curve peaks near the end of the 90-day window."></a>
      <br><strong>Lower the transmission rate</strong><br>
      Compare the new curve with the previous run.
    </td>
  </tr>
</table>

## The SIR model

Each person belongs to one group at a time. The arrows show how many people per day move from one group to the next.

```mermaid
flowchart LR
    S("S · Susceptible") -->|"βSI / N"| I("I · Infected")
    I -->|"γI"| R("R · Recovered")
    style S fill:#EAF1FF,stroke:#326FED,color:#153E93,stroke-width:2px
    style I fill:#FFF0F2,stroke:#ED435C,color:#A31835,stroke-width:2px
    style R fill:#E5F8F1,stroke:#0CA57D,color:#065E48,stroke-width:2px
```

The total population stays fixed at $S + I + R = N$. The infected group grows while new infections outpace recoveries. For $I > 0$ and $\beta > 0$, the two rates balance when $S = \gamma N / \beta$.

<details>
<summary><strong>Equations, assumptions and parameter ranges</strong></summary>

$$
\begin{aligned}
\frac{dS}{dt} &= -\beta \frac{SI}{N} \\
\frac{dI}{dt} &= \phantom{-}\beta \frac{SI}{N} - \gamma I \\
\frac{dR}{dt} &= \phantom{-}\gamma I
\end{aligned}
$$

| Input | Meaning | Accepted values | Default |
| :--- | :--- | :--- | ---: |
| Population N | Total across the three groups | 1–10,000,000 people | 10,000 |
| Initial I and R | Infected and recovered at day zero | Whole, nonnegative counts with sum ≤ N | 10 and 0 |
| β | Transmission coefficient per day | 0–1 | 0.30 |
| γ | Recovery rate per day | 0.01–1 | 0.10 |
| Duration | Last day of the simulation | 1–365 whole days | 90 |
| Step h | Days between samples | 1, 0.5, 0.25 or 0.1 | 0.5 |
| Solver | Method shown in the simulator | Euler or RK4 | RK4 |

EpiScope computes $S(0) = N - I(0) - R(0)$. At the default rates, the mean infectious period is $1/\gamma = 10$ days and the basic reproduction number is $R_0 = \beta/\gamma = 3$. The model uses continuous counts and rounds each displayed value independently.

The [classical SIR model](https://doi.org/10.1098/rspa.1927.0118) assumes uniform mixing, constant rates and lasting immunity. Births, deaths and migration are outside this model. An [invalid starting population](Academic%20Related/Presentation/Invalid-input.png) disables the run button and leaves the last completed results on screen.

</details>

## Numerical methods

Reset the simulator and open **Numerical analysis**. Both [Python solvers](core/numerical_methods.py) advance all three groups together. **Forward Euler** uses the slope at the start of each step. **Fourth-order Runge–Kutta (RK4)** combines four slopes with weights 1, 2, 2 and 1, then divides by six.

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="Academic%20Related/Presentation/Euler-and-RK4.png"><img src="Academic%20Related/Presentation/Euler-and-RK4.png" width="100%" alt="Euler and RK4 infection curves with a gap of 225.19 people on day 29.5."></a>
      <br><strong>Where do the solvers disagree?</strong><br>
      The largest gap is 225.19 people on day 29.5. Euler reaches its highest sample one day later than RK4.
    </td>
    <td width="50%" valign="top">
      <a href="Academic%20Related/Presentation/Peak-and-incidence.png"><img src="Academic%20Related/Presentation/Peak-and-incidence.png" width="100%" alt="The rate of change in active cases crosses zero between days 38 and 38.5."></a>
      <br><strong>When does growth stop?</strong><br>
      Linear interpolation and bisection put the turning point near day 38.358, between two samples.
    </td>
  </tr>
</table>

### What happens when the step gets smaller?

The gap between two curves tells us how much they disagree. To check accuracy, EpiScope compares each method with a finer RK4 run at $h/16$. It computes the root mean square error (RMSE) in active infections at the same 181 times. The reference is itself an approximation.

| Step in days | Steps | Euler RMSE in people | RK4 RMSE in people |
| ---: | ---: | ---: | ---: |
| 0.500 | 180 | 98.2709 | 0.0012821 |
| 0.250 | 360 | 49.1176 | 0.00008321 |
| 0.125 | 720 | 24.5506 | 0.000005281 |

In this run, halving the step from 0.5 to 0.25 days reduces Euler’s error by a factor of **2** and RK4’s by **15.41**.

<details>
<summary><strong>View the step-size experiment and numerical checks</strong></summary>

[![Step-size error table and the change in RMSE when the step is halved](Academic%20Related/Presentation/Step-size-error.png)](Academic%20Related/Presentation/Step-size-error.png)

| Check | How to read it |
| :--- | :--- |
| Highest sample | With a half-day step, Euler gives 3,066.52 on day 39.5 and RK4 gives 3,007.68 on day 38.5. **Pending** means the curve is still rising at the end of the run. |
| Net change in I | Finite differences estimate the daily change in active infections. The endpoints use one-sided estimates. |
| New infections | $S(0) - S(T)$ excludes the initial cases. Trapezoidal integration of the infection rate gives a separate check that can overshoot on a coarse grid. |
| Population balance | The program tracks the largest deviation of $S + I + R$ from $N$. A solver can conserve population and still misplace the peak. |

See [`core/analysis.py`](core/analysis.py) for the calculations and special cases, including zero initial infections.

</details>

## Data and reports

**Data & reports** keeps uploaded observations separate from the simulator. Choose **Load sample** to examine the [synthetic CSV](data/sample_sir_observations.csv), or **Choose CSV** to inspect your own aggregate counts. Uploads stay in the server session and never change the simulation parameters.

<p align="center">
  <a href="Academic%20Related/Presentation/Data-and-reports.png"><img src="Academic%20Related/Presentation/Data-and-reports.png" width="100%" alt="Data and reports screen with a CSV upload area on the left and PDF and CSV downloads for the last simulation on the right."></a>
</p>

| Download | Contents |
| :--- | :--- |
| **Simulation PDF** | Two pages with the inputs, population curves, solver comparison, numerical checks and assumptions. |
| **Simulation CSV** | Full-precision values for every time step in the last completed run. You can upload it directly. |
| **Processed CSV** | Uploaded rows with an extra `net_infected_change_per_day` column. Remove that column before importing again. |

<details>
<summary><strong>Inspect the synthetic example and CSV format</strong></summary>

The sample comes from a separate RK4 run with 25 initial infections, β = 0.32 and γ = 0.10. Its 61 daily snapshots reach a high of **3,247 active infections on day 31**. Run `python -m data.dataset_generator` from the project root to regenerate the sample file.

[![Synthetic observations with three population curves, a peak on day 31 and a table of daily counts](Academic%20Related/Presentation/Synthetic-observations.png)](Academic%20Related/Presentation/Synthetic-observations.png)

The area under the infected curve measures **infected person-days**. One person infected for two days contributes two person-days. The trapezoidal estimate for this sample is 88,529.5 person-days.

Use these four columns in this order. The three rows below illustrate irregular time intervals.

```csv
day,susceptible,infected,recovered
0,990,10,0
1,987,12,1
2.5,981,15,4
```

- Supply active infections at each time. Daily new cases and cumulative cases measure different quantities. Use aggregate, non-identifying data.
- Use UTF-8, comma separators and 2–10,000 complete rows up to 1,000,000 bytes. Optional metadata lines before the header can start with `#`.
- Values must be finite and between 0 and 10 billion. Days must increase by at least 0.000001. The population must be at least one and stay constant within `max(0.000001, 1e-10 × N)`.
- Rising S, falling R or a return of I after zero trigger a warning. Very short intervals can amplify noise in the estimated rate of change.
- Choose **Clear** to remove the uploaded analysis. EpiScope does not fit β or γ to uploaded data.

</details>

## Development

| Location | Responsibility |
| :--- | :--- |
| [`app.py`](app.py) | Streamlit entry point, session state and simulation cache |
| [`core/`](core/) | SIR equations, numerical solvers, error analysis and ReportLab PDF generation |
| [`assets/`](assets/) | JavaScript controls, SVG charts, responsive styles, icons and fonts |
| [`data/`](data/) | CSV validation, export and reproducible sample generation |
| [`tests/`](tests/) | Python regression tests and the optional Chrome workflow |
| [`.streamlit/`](.streamlit/) | Theme and server defaults |
| [`Academic Related/Presentation/`](Academic%20Related/Presentation/) | Application screenshots, [full presentation](Academic%20Related/Presentation/EpiScope-Project-Presentation.mp4) and [English captions](Academic%20Related/Presentation/EpiScope-Project-Presentation.srt) |

<details>
<summary><strong>Run the Python and browser tests</strong></summary>

With the virtual environment active, install the [test dependencies](requirements-dev.txt) and run the Python suite. It covers solver accuracy, conservation, boundary cases, CSV validation and PDF output.

```bash
python -m pip install -r requirements-dev.txt
python -B -m pytest -p no:cacheprovider -q
```

To use the virtual environment without activating it, replace `python` with `.\.venv\Scripts\python.exe` on Windows or `.venv/bin/python` on macOS and Linux.

For the optional [browser checks](tests/browser.cjs), start the simulator, then open a second terminal in the project root. This step requires Chrome, Node.js and Playwright.

```bash
npm install --no-save --package-lock=false playwright
node tests/browser.cjs
```

Set `EPISCOPE_URL` if the local server uses an address other than `http://127.0.0.1:8502`.

</details>

<details>
<summary><strong>Deploy on Streamlit Community Cloud</strong></summary>

In [Streamlit Community Cloud](https://docs.streamlit.io/deploy/streamlit-community-cloud/deploy-your-app/deploy), select the repository and branch containing the app. Set the main file to `app.py` and choose Python 3.12. The [runtime dependencies](requirements.txt) install from the repository root. No application secrets are required.

Keep the assets, their licenses and the sample CSV with the app. Review staged files before publishing to keep personal coursework and enrollment details private.

Keep `EpiScope-Project-Presentation.mp4` and its matching `.srt` file in `Academic Related/Presentation/`. Push the video with Git because it exceeds GitHub's browser upload limit. Add `?watch=presentation` to the app URL to open the player directly.

</details>

## Academic context

EpiScope was developed for **Numerical Analysis Lab · Project 13** at **Bahria University Karachi Campus**. It explores how numerical choices affect estimates of infection spread in a closed population. The examples are synthetic and cannot predict clinical outcomes.

The interface uses a [Streamlit component](https://docs.streamlit.io/develop/api-reference/custom-components/st.components.v2.component) with locally bundled [Inter](assets/Inter-LICENSE.txt) type and [Lucide](assets/Lucide-LICENSE.txt) icons.

<p align="center"><a href="#quick-start">Run EpiScope</a> &nbsp;·&nbsp; <a href="#the-sir-model">Review the model</a> &nbsp;·&nbsp; <a href="Academic%20Related/Presentation/">Browse screenshots</a></p>
