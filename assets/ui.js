const plotArea = (id, label) =>
  `<div class="plot" id="${id}" tabindex="0" role="group" aria-label="${label}. Use the arrow keys to inspect samples."><svg width="100%" height="100%" aria-hidden="true"></svg><div class="tip" aria-live="polite" hidden></div></div>`;
const btn = (id, label, symbol, style = "quiet") =>
  `<button type="button" id="${id}" class="${style}">${icon(symbol, 17)}${label}</button>`;
const square = (id, label, symbol) =>
  `<button class="square" type="button" id="${id}" title="${label}" aria-label="${label}">${icon(symbol, 18)}</button>`;
const fieldHelp = (text) =>
  `<span class="help" tabindex="0" aria-label="${text}">${icon("info", 14)}<span role="tooltip">${text}</span></span>`;
const table = (headers, rows) =>
  `<div class="scroll"><table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((v) => `<td>${v}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
// A conceptual S → I → R diagram. No random samples or external artwork.
function progression() {
  const colors = ["blue", "red", "green"];
  const nodes = colors
    .map((c, i) => {
      const dots = Array.from({ length: 16 }, (_, j) => {
        const a = (2 * Math.PI * j) / 16,
          rad = 29 + (j % 3) * 2;
        return `<circle cx="${(rad * Math.cos(a)).toFixed(1)}" cy="${(rad * Math.sin(a)).toFixed(1)}" r="${j % 3 ? 1.4 : 2.1}" opacity="${j % 2 ? 0.36 : 0.75}"/>`;
      }).join("");
      return `<g transform="translate(${86 + 132 * i} 50)" fill="var(--${c})">
 <circle r="39" opacity=".055"/><circle r="26" opacity=".1"/><circle r="21" fill="var(--paper)" stroke="var(--${c})" stroke-opacity=".65"/>
 <g class="orbit" style="animation-delay:${i * 0.16}s">${dots}</g>
 <text text-anchor="middle" y="6" font-size="18" font-weight="690">${"SIR"[i]}</text></g>`;
    })
    .join("");
  return `<svg viewBox="0 0 436 100" class="progression" aria-hidden="true">
 <g stroke="var(--violet)" stroke-width="1.3" fill="none">
 <path opacity=".25" d="M0 57 Q32 48 43 50 M393 50 Q422 50 436 38"/>
 ${[86, 218].map((x) => `<g transform="translate(${x} 50)"><path d="M40 0H90 M83 -5L90 0L83 5" opacity=".55"/><path class="pulse" d="M40 0H85" stroke-width="3" stroke-linecap="round" stroke-dasharray="3 52"/></g>`).join("")}
 </g>${nodes}</svg>`;
}

function sparkline(r, key) {
  const values = r[key],
    max = Math.max(...values),
    last = values.length - 1;
  const step = Math.max(1, Math.ceil(last / 70));
  const coordinates = (i) =>
    `${((82 * i) / last).toFixed(1)},${(34 - (30 * values[i]) / (max || 1)).toFixed(2)}`;
  const path = values
    .map((_, j) => (j % step === 0 || j === last || j === r.peak ? coordinates(j) : ""))
    .filter(Boolean)
    .join(" ");
  const dot = coordinates(key === "I" ? r.peak : last).split(",");
  return `<svg viewBox="-2 0 89 38" aria-hidden="true" class="spark"><defs><linearGradient id="mini${key}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".22"/><stop offset="1" stop-color="currentColor" stop-opacity=".02"/></linearGradient></defs>
 <polygon points="0,36 ${path} 82,36" fill="url(#mini${key})"/>
 <polyline points="${path}" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linejoin="round"/>
 <circle cx="${dot[0]}" cy="${dot[1]}" r="3" fill="currentColor"/></svg>`;
}

function sampleTable(r, page) {
  const start = page * 8,
    end = Math.min(start + 8, r.t.length);
  const jump = r.root.status === "crossed" ? "Peak" : "Highest";
  return `<div class="between wrap legendline"><small>${r.p.method} · ${fmt(r.t.length)} samples · step of ${r.p.step} day</small>
 <div class="tools">${r.I[r.peak] > 0 ? btn("jumphigh", jump + " row", "activity") : ""}${btn("tablecsv", "SIR CSV", "download")}</div></div>
 ${table(
   ["Day", "Susceptible", "Infected", "Recovered", "Total", "Change in I / day"],
   r.t.slice(start, end).map((t, k) => {
     const j = start + k;
     return [
       j === r.peak && r.I[j] > 0 ? `<b class="highday">${fmt(t, 2)}</b>` : fmt(t, 2),
       ...[r.S[j], r.I[j], r.R[j]].map((n) => fmt(n, 2)),
       fmt(r.S[j] + r.I[j] + r.R[j], 2),
       precise(r.rate[j]),
     ];
   }),
 )}
 <div class="pager">${square("firststep", "First rows", "chevrons-left")}${square("prevstep", "Previous rows", "chevron-left")}
 ${start + 1}–${end} of ${r.t.length}
 ${square("nextstep", "Next rows", "chevron-right")}${square("laststep", "Last rows", "chevrons-right")}</div>
 <small>The last column estimates the daily change in active infections from nearby rows. Totals use unrounded counts.</small>`;
}

const stat = (name, value, caption, symbol, c, trend = "") =>
  `<div class="card stat" style="--tone:var(--${c});--wash:var(--${c}bg)"><div><span class="stat-icon">${icon(symbol, 17)}</span>${name}</div><strong>${value}</strong><small>${caption}</small>${String(value).length < 8 ? trend : ""}</div>`;
const intro = (
  title,
  desc,
) => `<div class="intro"><div><h1>${title}</h1><p>${desc}</p></div>${progression()}<div class="actions"><button class="outline" id="export" aria-label="Export results" aria-expanded="false">${icon("download", 17)}Export results ${icon("chevron-down", 15)}</button>
<div id="downloads" hidden>${btn("pdf", "Simulation PDF", "file-text")}${btn("csv", "Simulation CSV", "file-spreadsheet")}<small>Uses the last completed run</small></div></div></div>`;
const insight = (title, body) =>
  `<aside class="insight"><span>${icon("lightbulb", 20)}</span><div><h3>${title}</h3><p>${body}</p></div></aside>`;
function inputs(p, steps) {
  const population = (key, title, min) =>
    `<label class="number">${title}<input type="number" name="${key}" value="${Number.isFinite(p[key]) ? p[key] : ""}" required min="${min}" max="10000000" step="1"></label>`;
  const slider = (key, name, help, min, max, step) => `<div class="slider">
 <div class="between"><div><label for="${key}">${name}</label>${fieldHelp(help)}</div>
 <input aria-label="${name}" id="${key}" type="number" name="${key}" min="${min}" max="${max}" step="${step}" value="${Number.isFinite(p[key]) ? (Number.isInteger(p[key] * 100) && step !== 1 ? p[key].toFixed(2) : p[key]) : ""}" required></div>
 <input aria-label="Adjust ${name}" type="range" data-field="${key}" min="${min}" max="${max}" step="${step}" value="${p[key]}"></div>`;
  return `<form id="params" class="card">
 <button type="button" class="edit-mobile" id="edit" aria-expanded="false">${icon("sliders-horizontal")}Edit parameters ${icon("chevron-down", 17)}</button>
 <div class="between formtop"><h2>${icon("sliders-horizontal", 19)} Parameters</h2>${btn("reset", "Reset", "rotate-ccw")}</div>
 <div class="fields">
  ${population("population", "Total population (N)" + fieldHelp("Use the 10,000-person example or enter your group size, infected and recovered counts. We calculate the rest. No CSV is needed."), 1)}
  <div class="pair">${population("infected", "Initial infected", 0)}${population("recovered", "Initial recovered", 0)}</div>
  <div class="sus"><span>Initial susceptible</span><strong id="sus"></strong></div>
  <hr>
  ${slider("beta", "Transmission rate (β)", "Per day. New infections enter I at rate βSI/N. Higher β increases transmission.", 0, 1, 0.01)}
  ${slider("gamma", "Recovery rate (γ)", "Per day. Recoveries leave I at rate γI. The mean time infected is 1/γ days.", 0.01, 1, 0.01)}
  ${slider("duration", "Duration (days)", "How long to follow the population from day 0.", 1, 365, 1)}
  <hr>
  <div class="pair settings">
  <label>Solver<select name="method">${["RK4", "Euler"].map((x) => `<option ${x === p.method ? "selected" : ""}>${x}</option>`).join("")}</select></label>
  <label>Step (days)<select name="step">${steps.map((x) => `<option ${x === p.step ? "selected" : ""}>${x}</option>`).join("")}</select></label>
  </div>
 </div>
 <div class="formfoot"><p id="validation" aria-live="polite" hidden></p><button type="submit" class="primary" id="run">${icon("play", 17)}Run simulation</button></div>
 </form>`;
}
function simulator(r, state, steps) {
  const { p, root } = r,
    peak = root.status === "crossed",
    none = root.status === "none",
    growing = root.status === "rising";
  const at = r.peak,
    last = r.R.at(-1),
    share = (v) => fmt((100 * v) / p.population, 1) + "% of population";
  return (
    intro(
      "Infection spread simulator",
      "Choose a starting population and see how infections change over time.",
    ) +
    `
 <div class="layout">${inputs(state.draft, steps)}
 <section class="results">
 <div class="stats">
 ${stat(peak ? "Peak infected" : "Highest infected", fmt(r.I[at]), share(r.I[at]), "activity", "red", sparkline(r, "I"))}
 ${stat(growing ? "Peak day" : none ? "Peak day" : peak ? "Peak day" : "Highest on", growing ? "Pending" : none ? "None" : "Day " + fmt(r.t[at], 2), growing ? "Still increasing" : none ? "No infections" : peak ? "Highest sample" : "No growth phase", "calendar-days", "violet")}
 ${stat("Recovered", fmt(last), "By day " + p.duration, "shield-check", "green", sparkline(r, "R"))}
 ${stat("Basic R₀", r.basic.toFixed(2), "β / γ at full susceptibility", "network", "blue")}
 </div>
 <div class="card chart" id="simchart">
 <div class="between charthead"><h2>Population over time</h2>
 <div class="tools"><div class="segments"><button id="people" aria-pressed="${!state.percent}">People</button><button id="percent" aria-pressed="${state.percent}">Percent</button><button id="tableview" aria-pressed="false">${icon("table-2", 14)}Table</button></div>
 ${square("expand", "Expand chart", "maximize-2")}</div></div>
 <div id="samples" hidden></div><div class="between legendline">${legend(groups)}<small>${p.method} &nbsp;·&nbsp; h = ${p.step} d</small></div>
 ${plotArea("sir", "Population over time")}
 <div class="snapshot">
 <button class="circle" id="play" title="Play through samples" aria-label="Play through samples">${icon("play", 15)}</button>
 <div class="day"><b id="day"></b><input type="range" id="scrub" aria-label="Inspect day" min="0" max="${r.t.length - 1}" value="${state.index}"></div>
 <div class="counts">${groups.map(([key, name, color]) => `<div><small><i style="--c:var(--${color})"></i>${name}</small><b id="value${key}"></b></div>`).join("")}</div></div>
 </div>
 ${insight(growing ? "The peak is still ahead" : peak ? "Why infections decline" : none ? "No transmission" : "Why infections don’t grow", r.summary + (state.previous ? `<span class="history" style="display:block">Previous run with β = ${state.previous.beta} and γ = ${state.previous.gamma} reached a high of ${fmt(state.previous.count)} on day ${fmt(state.previous.day, 2)}.</span>` : ""))}
 </section></div>`
  );
}

const methods = [
  ["rk", "RK4", "violet"],
  ["eu", "Euler", "amber", true],
];
function comparison(r) {
  const { p, compare } = r,
    e = compare.Euler,
    k = compare.RK4,
    step = k.first;
  const firstSlope = e.first.slope_I,
    blend = step.weighted_slope.slope_I;
  const reading = !p.infected
    ? "With no initial infections both curves stay at zero."
    : [e, k].some((d) => d.status === "rising")
      ? "At least one curve is still rising. Extend the run to look for a peak."
      : [e, k].every((d) => d.status === "initial")
        ? "Neither curve rises above its starting value."
        : e.day === k.day
          ? "Both methods reach their highest sampled count on the same day."
          : `Euler reaches its highest sample <b>${fmt(Math.abs(e.day - k.day), 3)} ${Math.abs(e.day - k.day) === 1 ? "day" : "days"} ${e.day > k.day ? "later" : "earlier"}</b> than RK4.`;
  const gapText =
    r.gap === 0
      ? "The two methods agree at all sampled times."
      : `The largest gap is <b>${precise(r.gap)} people</b> on day ${fmt(r.gap_day, 2)}.`;
  const equation = (name, slope, result) =>
    `<div><b>${name}</b><span>${fmt(p.infected)} + ${p.step} × (${precise(slope)}) ≈ <strong>${precise(result)}</strong></span></div>`;
  return `<div class="dual compare">
 <article class="card pane inspect"><div class="between wrap"><h2 id="quantity">Active infections</h2><div class="segments">
 <button id="curves" aria-pressed="true">Both curves</button><button id="gap" aria-pressed="false">Gap only</button></div></div>
 <div id="key">${legend(methods)}</div>
 ${plotArea("methods", "Euler and RK4 comparison")}
 <div class="reading"><div class="between"><b id="compareDay"></b><button class="jumpto" id="largest">${icon("activity", 16)}Largest gap</button></div>
 <input type="range" id="compareTime" aria-label="Compare on day" min="0" max="${r.t.length - 1}" step="1">
 <div class="readouts">${["Euler", "RK4", "Absolute gap"].map((name, j) => `<div><small>${name}</small><strong id="number${j}"></strong></div>`).join("")}</div>
 </div></article>
 <article class="card pane explain"><h2>How do the methods differ?</h2>
 <p>Both methods start with <b>${fmt(p.infected)} infected</b> and use the same rates and ${p.step}-day step. Only the way they calculate the next values changes.</p>
 <p><b>Euler</b> uses the slope at the start of the step. <b>RK4</b> combines four slopes to follow the curve as it bends.</p>
 ${table(
   ["Method", "Highest infected", "Day"],
   [e, k].map((d, j) => [j ? "RK4" : "Euler", fmt(d.high, 2), d.high ? fmt(d.day, 2) : "—"]),
 )}
 <p>${reading}</p>
 <div class="note"><b>How to read the gap</b><p>Compare the infected counts on the <b>same day</b> and subtract the smaller from the larger. ${gapText}</p>
 <button id="toError" class="jumpto">Which is more accurate? ${icon("arrow-right", 16)}</button></div>
 </article></div>
 <article class="card pane work"><h2>First step from day 0 to day ${p.step}</h2>
 <p>At day 0, new infections enter at βSI/N and recoveries leave at γI. The net change per day is <b>${precise((p.beta * r.S[0] * p.infected) / p.population)} − ${precise(p.gamma * p.infected)} ≈ ${precise(firstSlope)}</b>.</p>
 <p>Next infected count ≈ current count + step in days × estimated net rate.</p>
 <div class="equations">${equation("Euler", firstSlope, e.first.next_state.I)}${equation("RK4", blend, step.next_state.I)}</div>
 <details><summary>Where do the four RK4 slopes come from?</summary>
 <p>At each stage we update all three groups together, then evaluate the net rate βSI/N − γI using that stage’s S and I. Rates below are in people per day.</p>
 ${table(["Start k₁", "Midpoint k₂", "Midpoint k₃", "End k₄", "Weighted rate"], [[...[1, 2, 3, 4].map((j) => precise(step["stage_" + j]["k" + j + "_I"])), precise(blend)]])}
 <p>Use k₁ for the first half-step estimate, k₂ for a second midpoint estimate, and k₃ to estimate the end state. Each estimate starts from the original state. RK4 then uses (k₁ + 2k₂ + 2k₃ + k₄) / 6.</p></details>
 </article>`;
}

// Show how many steps fit inside the original interval.
function stepGrid(h, index) {
  const n = 2 ** index;
  const dots = Array.from(
    { length: n + 1 },
    (_, i) => `<circle cx="${3 + (56 * i) / n}" cy="6" r="2.8" />`,
  ).join("");
  return `<span class="stepgrid">${h}<svg aria-hidden="true" viewBox="0 0 62 12"><path d="M3 6H59" stroke="currentColor"/>${dots}</svg></span>`;
}
function accuracy(r) {
  const errorLabel = (v) =>
    v > 0 && v < 1e-7 ? v.toExponential(3) : fmt(v, v < 0.001 ? 9 : v < 1 ? 7 : 4);
  const { p, errors } = r,
    first = errors[0],
    next = errors[1];
  const result =
    Math.max(first.Euler, first.RK4) <= 1e-13 * p.population
      ? "Both errors are zero or very small relative to the population."
      : first.Euler === first.RK4
        ? "Both methods have the same error at this step."
        : `<b>${first.Euler < first.RK4 ? "Euler" : "RK4"}</b> follows the reference more closely at the selected step size.`;
  const change = (name) => {
    const a = first[name],
      b = next[name];
    if (Math.max(a, b) <= 1e-13 * p.population) return "Near zero";
    if (b === 0) return "Falls to zero";
    if (a === b) return "Unchanged";
    if (b > a) return "Increases";
    return a / b < 1.005 ? "Slight decrease" : `÷ ${fmt(a / b, 2)}`;
  };
  return `<div class="dual errors">
 <article class="card pane">
 <h2>Which method is closer?</h2>
 <p>We repeat the simulation with shorter steps. For each row we compare both methods against a finer RK4 run with a step of <b>${p.step / 16} day</b>.</p>
 <p>The table shows the root mean square error (RMSE) in <b>infected people</b>. Smaller values mean closer agreement.</p>
 ${table(
   ["Step (days)", "Steps", "Euler RMSE", "RK4 RMSE"],
   errors.map((v, i) => [
     stepGrid(v.step, i),
     fmt(Math.round(p.duration / v.step)),
     errorLabel(v.Euler),
     errorLabel(v.RK4),
   ]),
 )}
 <div class="note">${result} The reference is itself an approximation. This comparison tells us how closely the methods solve the model. A real outbreak could follow a different path.</div>
 </article>
 <article class="card pane">
 <h2>What happens when we halve the step?</h2>
 <p>Going from ${first.step} to ${next.step} day doubles the number of steps. Each row uses the same duration and starting population.</p>
 <div class="factors">${["Euler", "RK4"].map((name, j) => `<div><span>${name} error</span><strong>${change(name)}</strong><small>${j ? 4 : 1} slope ${j ? "evaluations" : "evaluation"} per step</small></div>`).join("")}</div>
 <p>For smooth curves with small steps, Euler’s error typically falls by a factor of 2 and RK4’s by a factor of 16. Rounding can hide that pattern near zero.</p>
 <details open><summary>How is RMSE calculated?</summary>
 <p>At the same ${fmt(r.t.length)} times, subtract the reference infected count from each estimate. Square the differences, take their mean, then take the square root.</p>
 <code>RMSE = √[ Σ (I − I<sub>ref</sub>)² / ${fmt(r.t.length)} ]</code></details>
 </article></div>`;
}

function applied(r) {
  const { p, root } = r,
    max = Math.max(...r.rate),
    min = Math.min(...r.rate);
  const reason = {
    initial:
      "Recoveries match or exceed new infections from the start. The highest infected count is at day 0.",
    none: "No one starts infected, so there is no peak to locate.",
    rising:
      "New infections still exceed recoveries at the last sample. Extend the duration to look for a peak.",
  };
  const turning =
    root.status === "crossed"
      ? `<div class="measure">Day ${fmt(root.day, 3)} <small>estimated turning point</small></div>
 <p>The highest sampled infected count is <b>${fmt(r.I[r.peak], 2)} on day ${fmt(r.t[r.peak], 2)}</b>. The growth rate can change sign between samples.</p>
 <p>Between days ${root.bracket.map((v) => fmt(v, 2)).join(" and ")}, the susceptible count reaches ${fmt(root.threshold, 2)}. Below this value, recoveries outpace new infections.</p>
 <details><summary>How bisection locates the peak</summary><p>For positive I, its growth switches sign when βS/N − γ = 0. We draw a straight line between the two computed S values. ${root.iterations ? `Bisection keeps the half-interval containing the crossing. After ${root.iterations} halvings the interval is at most 0.000001 day wide.` : "The endpoint already matches the threshold."} Solver and interpolation errors remain.</p>
 <p>As an independent check, I + S − S* ln(S) is constant along the continuous solution for S &gt; 0, with S* = γN/β. At S = S* the theoretical peak is ${fmt(r.theory, 2)} infected.</p></details>`
      : `<p>${reason[root.status]}</p>`;
  return `<div class="dual applied">
 <article class="card pane"><h2>When does the curve turn?</h2>${turning}</article>
 <article class="card pane"><h2>How many people became infected?</h2>
 <div class="measure">${fmt(r.depletion, 4)} <small>new infections from the drop in S</small></div>
 <p>We count new infections through day ${p.duration}, excluding the ${fmt(p.infected)} initially infected. The final active count is <b>${fmt(r.I.at(-1), 2)}</b>.</p>
 <p>Integrating the infection rate with trapezoids gives ${fmt(r.incidence, 4)}. The estimates differ by ${precise(Math.abs(r.incidence - r.depletion))} people.</p>
 ${r.quadrature_overshoot ? '<p class="warn">The integral exceeds the initial susceptible count. Use the drop in S for the count and try a smaller step.</p>' : ""}
 <details><summary>How the trapezoidal rule adds cases</summary><p>At each time we calculate the new infection rate βSI/N. For each interval, multiply the average of its two endpoint rates by the interval length. Sum these areas and compare with S(0) − S(T).</p></details></article></div>
 <article class="card pane"><h2>How fast is the active count changing?</h2>
 <p>Numerical differentiation estimates the slope from nearby infected counts. Above zero, active infections rise. Below zero, they fall.</p>
 ${plotArea("rates", "Rate of change of infected people per day")}
 <div class="between wrap"><span>Highest rate &nbsp; <b>${precise(max)} / day</b> on day ${fmt(r.t[r.rate.indexOf(max)], 3)}</span><span>Lowest rate &nbsp; <b>${precise(min)} / day</b> on day ${fmt(r.t[r.rate.indexOf(min)], 3)}</span></div>
 <details><summary>How we calculate the slope and check the total</summary><p>Inside the simulation we use [I(t + h) − I(t − h)] / (2h). At the ends we use one-sided differences. With two samples there is just one slope.</p>
 <p>For ${p.method}, the largest deviation of S + I + R from ${fmt(p.population)} is ${r.drift.toExponential(2)} people. This checks the population total. To check timing and magnitude, compare step sizes.</p></details></article>`;
}
function analysis(r, tab) {
  const { p } = r;
  return (
    intro(
      "Numerical analysis",
      `${fmt(p.population)} people · β = ${p.beta} · γ = ${p.gamma} · ${p.duration} days · h = ${p.step} day · ${p.method} selected`,
    ) +
    `<div class="tabs">${["Euler vs RK4", "Step-size error", "Peak & incidence"].map((x, j) => `<button data-tab="${j}" aria-pressed="${tab === j}">${x}</button>`).join("")}</div>${[comparison, accuracy, applied][tab](r)}`
  );
}
function reports(data, pagination) {
  const { run: r, upload: u } = data;
  let results = "";
  if (u) {
    let j = u.peak,
      page = pagination * 10,
      end = Math.min(page + 10, u.t.length);
    const high = Math.max(...u.rate),
      low = Math.min(...u.rate);
    results = `<article class="card pane"><div class="between wrap"><h2>SIR observations</h2><div class="tools">${btn("processed", "Processed CSV", "download", "outline")}${btn("clear", "Clear", "x")}</div></div>
   <p>${u.synthetic ? "Synthetic simulation data · " : ""}${fmt(u.t.length)} records · ${fmt(u.population, 3)} people · Day ${fmt(u.t[0], 6)} to ${fmt(u.t.at(-1), 6)}</p>
   ${u.warning ? '<p class="warn">These records depart from closed SIR behavior. Check for rising S, falling R or infections returning from zero. The chart describes the uploaded values.</p>' : ""}
   ${legend(groups)}${plotArea("uploaded", "Uploaded compartments")}
   <p>The highest recorded infected count was <b>${fmt(u.I[j], 4)} on day ${fmt(u.t[j], 6)}</b> (first occurrence). A higher value could fall between samples. Estimated net change ranges from ${precise(low)} to ${precise(high)} people per day. Short intervals and noise can amplify these estimates.</p>
   <p>Trapezoids under the infected curve give <b>${fmt(u.person_days, 2)} infected person-days</b>. This measures time spent infected. One person infected for two days contributes two person-days.</p>
   ${table(
     ["Day", "Susceptible", "Infected", "Recovered", "Net change / day"],
     u.t
       .slice(page, end)
       .map((_, idx) =>
         ["t", "S", "I", "R", "rate"].map((k) =>
           k === "rate" ? precise(u[k][page + idx]) : fmt(u[k][page + idx], 6),
         ),
       ),
   )}
   <div class="pager">${square("prev", "Previous rows", "chevron-left")}${page + 1}–${end} of ${u.t.length}${square("next", "Next rows", "chevron-right")}</div></article>`;
  }
  return (
    intro("Data & reports", "Explore a separate dataset or download results from your simulation.") +
    `
 <div class="dual data"><article class="card pane"><h2>Upload observations</h2>
 <p>Use a UTF-8 CSV with these four columns in order.</p>
 <code>day,susceptible,infected,recovered</code>
 <p>Use 2–10,000 complete rows, increasing days, non-negative counts and a constant total population. Maximum 1 MB. Use aggregate counts only. Uploads stay in this session.</p>
 <input hidden type="file" id="file" accept=".csv,text/csv">
 <button class="drop" id="choose">${icon("cloud-upload", 26)}<b>Choose CSV</b> or drop a file here</button>
 <p role="alert" id="fileerror" hidden></p>
 <div class="example"><h3>Try a synthetic dataset</h3>
 <p>61 daily snapshots from a separate RK4 run with 25 people infected at the start. This is a simulated example.</p>
 <div class="row wrap">${btn("trySample", "Load sample", "flask-conical", "outline")}${btn("sample", "Download sample CSV", "download")}</div></div></article>
 <article class="card pane"><h2>Current simulation</h2>
 <p>${r.p.method} on ${fmt(r.p.population)} people for ${r.p.duration} days. Downloads use your last completed run.</p>
 <div class="distribution"><h3>Day ${r.p.duration}</h3>
 <div class="stack">${groups.map(([key, , c]) => `<span style="width:${(100 * r[key].at(-1)) / r.p.population}%;background:var(--${c})"></span>`).join("")}</div>
 <div class="legend">${groups.map(([key, name, c]) => `<span><i style="--c:var(--${c})"></i>${name} <b>${fmt(r[key].at(-1))}</b></span>`).join("")}</div></div>
 <div class="exportitem"><h3>${icon("file-text")}Simulation report</h3><p>Two pages with parameters, charts, method comparison, numerical checks and assumptions.</p>${btn("report", "Download PDF", "download", "outline")}</div>
 <div class="exportitem"><h3>${icon("file-spreadsheet")}Simulation results</h3><p>All ${fmt(r.t.length)} time points, ready to upload here.</p>${btn("results", "Download CSV", "download", "outline")}</div></article></div>${results}`
  );
}
function guide(data) {
  let r = data.run;
  return `<dialog id="guide" aria-label="SIR model guide"><div class="between"><h2>How the SIR model works</h2>${square("close", "Close guide", "x")}</div>
 <p>The population N stays fixed. Each person belongs to one group at a time.</p>
 <button type="button" id="watch" aria-haspopup="dialog">
   <span class="film-play">${icon("play", 17)}</span>
   <span><strong>Watch the project presentation</strong><small>2:47 · English captions</small></span>
   ${icon("chevron-right", 18)}
 </button>
<h3>Where do the numbers come from?</h3>
<p>The example starts with 10,000 people, 10 infected and 0 recovered. That leaves 9,990 susceptible. Under Parameters, enter your own three counts and choose Run simulation. The model calculates every later row from the starting counts and rates.</p>
<p>Data &amp; reports lets you inspect a separate CSV. Loading a file leaves your parameters and simulation unchanged.</p>
 <div class="flow">${legend(groups)}</div>
 <p><b>Susceptible</b> people can catch the infection. <b>Infected</b> people can pass it on. <b>Recovered</b> people stay immune.</p>
 <code>dS/dt = −βSI/N<br>dI/dt = βSI/N − γI<br>dR/dt = γI<br>S + I + R = N</code>
 <h3>What drives the peak?</h3>
 <p>β controls transmission. γ controls recovery. In your last run, 1/γ gives a mean infectious period of ${fmt(r.period, 2)} days.</p>
 <p>Basic R₀ = β/γ = ${fmt(r.basic, 3)} assumes full susceptibility. Multiplying by S(0)/N gives ${fmt(r.effective, 4)} at the start. If I is positive, it grows when this effective ratio exceeds 1 and declines when the ratio drops below 1.</p>
 <h3>Try an experiment</h3><p>Lower β, run again and compare the peak. In Numerical analysis, inspect the two solvers and see what happens when the step is halved.</p>
 <h3>Assumptions</h3><ul>${data.assumptions.map((s) => `<li>${s}</li>`).join("")}</ul>
 <p>Compartment values are continuous. Rounded labels can differ from the exact total by a person.</p></dialog>`;
}
function download(filename, content, pdf = false) {
  const bytes = pdf ? Uint8Array.from(atob(content), (ch) => ch.charCodeAt(0)) : content;
  const url = URL.createObjectURL(
    new Blob([bytes], { type: pdf ? "application/pdf" : "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export default function ({ parentElement, data, setTriggerValue }) {
  const root = parentElement.querySelector("#scope");
  const r = data.run;
  let dark = false;
  try {
    dark = localStorage.getItem("episcope-theme") === "dark";
  } catch {}
  const state = (root.view ??= {
    dark,
    nav: 0,
    tab: 0,
    page: 0,
    percent: false,
    index: r.t.length - 1,
    samplePage: 0,
    showTable: false,
    compareIndex: r.gap_index,
    showGap: false,
    draft: { ...r.p },
  });
  const get = (id) => root.querySelector("#" + id);
  let disposals = [];
  const cleanup = () => {
    disposals.forEach((f) => f());
    disposals = [];
  };
  const on = (id, fn) => {
    let el = get(id);
    if (el) el.onclick = fn;
  };
  const notice = (id, s) => {
    const el = get(id);
    if (el) {
      el.textContent = s || "";
      el.hidden = !s;
    }
  };
  const send = (action, fields = {}) => {
    if (state.busy) return;
    state.busy = action;
    state.pendingRun = action === "run" && fields.params !== data.defaults ? r : null;
    root.setAttribute("aria-busy", "true");
    const primary = get(action === "run" ? "run" : "choose");
    if (action === "run")
      get("params")
        .querySelectorAll("input,select,button")
        .forEach((b) => (b.disabled = true));
    primary.textContent = action === "run" ? "Calculating…" : "Updating…";
    primary.disabled = true;
    setTriggerValue("event", { action, ...fields });
  };
  let completed = state.busy && state.rev !== data.rev;
  let flashed = completed && !data.error ? state.busy : null;
  if (completed) {
    if (state.busy === "run" && !data.error) {
      const before = state.pendingRun;
      state.previous = null;
      if (
        before &&
        ["population", "infected", "recovered", "duration", "method", "step"].every(
          (k) => before.p[k] === r.p[k],
        ) &&
        (before.p.beta !== r.p.beta || before.p.gamma !== r.p.gamma)
      ) {
        state.previous = {
          beta: before.p.beta,
          gamma: before.p.gamma,
          count: before.I[before.peak],
          day: before.t[before.peak],
        };
      }
      state.pendingRun = null;
      state.draft = { ...r.p };
      state.index = r.t.length - 1;
      state.samplePage = 0;
      state.compareIndex = r.gap_index;
      state.showTable = false;
      state.showGap = false;
      state.edit = false;
    }
    state.page = 0;
    state.busy = null;
  }
  state.rev = data.rev;
  root.setAttribute("aria-busy", String(!!state.busy));
  function setupInputs() {
    const form = get("params"),
      p = state.draft;
    get("edit").setAttribute("aria-expanded", String(!!state.edit));
    on("edit", () => {
      state.edit = !state.edit;
      get("edit").setAttribute("aria-expanded", String(state.edit));
    });
    const update = () => {
      const s = p.population - p.infected - p.recovered;
      const bad = [...form.querySelectorAll("input[name]")].find((el) => !el.validity.valid);
      const invalid = Boolean(bad) || s < 0;
      get("sus").textContent = Number.isInteger(s) && s >= 0 ? fmt(s) : "—";
      const units = bad?.step === "1" ? "a whole number" : "a value in steps of 0.01";
      const dirty = Object.keys(p).some((k) => p[k] !== r.p[k]);
      get("validation").classList.toggle("danger", invalid);
      notice(
        "validation",
        bad
          ? "Enter " + units + " from " + bad.min + " to " + bad.max + " for " + bad.name + "."
          : s < 0
            ? "Infected + recovered exceeds population."
            : dirty
              ? "Inputs changed. Results show the last run."
              : "",
      );
      get("run").disabled = invalid;
      for (let slider of form.querySelectorAll("[type=range]")) {
        slider.value = p[slider.dataset.field];
        paint(slider);
      }
    };
    update();
    form.oninput = (e) => {
      const el = e.target,
        key = el.name || el.dataset.field;
      p[key] = key === "method" ? el.value : el.value === "" ? NaN : Number(el.value);
      if (el.type === "range") get(key).value = p[key].toFixed(key === "duration" ? 0 : 2);
      update();
    };
    form.onsubmit = (e) => {
      e.preventDefault();
      send("run", { params: p });
    };
    on("reset", () => {
      state.draft = { ...data.defaults };
      send("run", { params: data.defaults });
    });
  }
  function paint(slider) {
    slider.style.setProperty(
      "--progress",
      ((+slider.value - slider.min) / (slider.max - slider.min)) * 100 + "%",
    );
  }
  function setupSimulation() {
    setupInputs();
    const draw = () =>
      plot(get("sir"), r, {
        total: r.p.population,
        percent: state.percent,
        peak: r.root.status === "crossed",
      });
    let stopPlot = draw();
    let timer;
    const scrub = get("scrub");
    function snapshot() {
      const j = state.index;
      get("day").textContent = "Day " + fmt(r.t[j], 2);
      for (let [key] of groups)
        get("value" + key).textContent = state.percent
          ? fmt((r[key][j] * 100) / r.p.population, 1) + "%"
          : fmt(r[key][j]);
      scrub.value = j;
      scrub.setAttribute("aria-valuetext", "Day " + fmt(r.t[j], 2));
      paint(scrub);
      get("sir").mark(j);
    }
    function pause() {
      clearInterval(timer);
      timer = null;
      get("play").innerHTML = icon("play", 15);
      get("play").title = "Play through samples";
      get("play").setAttribute("aria-label", "Play through samples");
    }
    scrub.oninput = () => {
      pause();
      state.index = Number(scrub.value);
      snapshot();
    };
    on("play", () => {
      if (timer) return pause();
      if (state.index >= r.t.length - 1) state.index = 0;
      get("play").innerHTML = icon("pause", 15);
      get("play").title = "Pause playback";
      get("play").setAttribute("aria-label", "Pause playback");
      snapshot();
      timer = setInterval(
        () => {
          state.index = Math.min(
            r.t.length - 1,
            state.index + Math.max(1, Math.round((r.t.length - 1) / 180)),
          );
          snapshot();
          if (state.index === r.t.length - 1) pause();
        },
        Math.max(60, 1800 / r.t.length),
      );
    });
    snapshot();

    const samples = get("samples");
    function paginate(page, focus) {
      const last = Math.floor((r.t.length - 1) / 8);
      state.samplePage = Math.min(last, Math.max(0, page));
      samples.innerHTML = sampleTable(r, state.samplePage);
      const destinations = { firststep: 0, prevstep: page - 1, nextstep: page + 1, laststep: last };
      for (const [id, dest] of Object.entries(destinations)) {
        get(id).disabled = dest < 0 || dest > last || dest === page;
        on(id, () => paginate(dest, id));
      }
      on("jumphigh", () => paginate(Math.floor(r.peak / 8), "jumphigh"));
      on("tablecsv", () => download("episcope_simulation.csv", r.csv));
      if (focus) get(focus).focus({ preventScroll: true });
    }
    const views = ["people", "percent", "tableview"];
    function switchView(key) {
      state.showTable = key === "tableview";
      for (const k of views) get(k).setAttribute("aria-pressed", String(k === key));
      samples.hidden = !state.showTable;
      for (const el of get("simchart").querySelectorAll(
        ":scope > .legendline, #sir, .snapshot, #expand",
      ))
        el.hidden = state.showTable;
      if (state.showTable) {
        pause();
        if (get("simchart").classList.contains("expanded")) toggle();
        paginate(state.samplePage);
      } else {
        state.percent = key === "percent";
        stopPlot();
        stopPlot = draw();
        snapshot();
      }
    }
    for (const key of views) on(key, () => switchView(key));
    const toggle = () => {
      const big = get("simchart").classList.toggle("expanded");
      get("expand").innerHTML = icon(big ? "minimize-2" : "maximize-2");
      get("expand").title = big ? "Restore chart" : "Expand chart";
      get("expand").setAttribute("aria-label", get("expand").title);
    };
    on("expand", toggle);
    if (state.showTable) switchView("tableview");
    disposals.push(() => {
      stopPlot();
      clearInterval(timer);
    });
  }

  function setupComparison() {
    const slider = get("compareTime"),
      graph = get("methods");
    let stop;
    function readout() {
      const j = state.compareIndex,
        t = r.t[j];
      slider.value = j;
      slider.setAttribute("aria-valuetext", "Day " + fmt(t, 2));
      paint(slider);
      get("compareDay").textContent = "Day " + fmt(t, 2);
      [r.compare.Euler.I[j], r.compare.RK4.I[j], r.differences[j]].forEach(
        (v, i) => (get("number" + i).textContent = precise(v)),
      );
      graph.mark(j);
    }
    function switchPlot(gap) {
      stop?.();
      state.showGap = gap;
      const series = gap ? [["differences", "Absolute gap", "violet"]] : methods;
      get("key").innerHTML = legend(series);
      get("quantity").textContent = gap ? "Absolute gap" : "Active infections";
      get("curves").setAttribute("aria-pressed", String(!gap));
      get("gap").setAttribute("aria-pressed", String(gap));
      stop = plot(
        graph,
        { t: r.t, rk: r.compare.RK4.I, eu: r.compare.Euler.I, differences: r.differences },
        {
          series,
          unit: gap ? "People" : "Infected people",
          onSelect: (j) => {
            state.compareIndex = j;
            readout();
          },
        },
      );
      readout();
    }
    slider.oninput = () => {
      state.compareIndex = Number(slider.value);
      readout();
    };
    on("largest", () => {
      state.compareIndex = r.gap_index;
      readout();
    });
    on("curves", () => switchPlot(false));
    on("gap", () => switchPlot(true));
    on("toError", () => root.querySelector('[data-tab="1"]').click());
    switchPlot(state.showGap);
    disposals.push(() => stop());
  }

  function setupReports() {
    const zone = get("choose");
    const upload = async (file) => {
      if (!file) return;
      if (!/\.csv$/i.test(file.name) || file.size > 1000000)
        return notice(
          "fileerror",
          "Choose a .csv file up to 1 MB. Any analysis below is from your previous upload.",
        );
      try {
        const text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
        send("upload", { text });
      } catch {
        notice("fileerror", "Could not read this file. Use UTF-8 encoding.");
      }
    };
    on("choose", () => get("file").click());
    get("file").onchange = (e) => {
      upload(e.target.files[0]);
      e.target.value = "";
    };
    zone.ondragover = (e) => {
      e.preventDefault();
      zone.classList.add("over");
    };
    zone.ondragleave = () => zone.classList.remove("over");
    zone.ondrop = (e) => {
      e.preventDefault();
      zone.classList.remove("over");
      upload(e.dataTransfer.files[0]);
    };
    on("trySample", () => send("upload", { text: data.sample }));
    on("sample", () => download("sample_sir_observations.csv", data.sample));
    if (data.upload) {
      const u = data.upload;
      disposals.push(plot(get("uploaded"), u, { total: u.population, points: true }));
      on("processed", () => download("episcope_processed.csv", u.csv));
      on("clear", () => send("clear"));
      get("prev").disabled = state.page === 0;
      get("next").disabled = (state.page + 1) * 10 >= u.t.length;
      on("prev", () => {
        state.page--;
        render();
      });
      on("next", () => {
        state.page++;
        render();
      });
    }
  }
  function render() {
    cleanup();
    root.classList.toggle("dark", state.dark);
    root.innerHTML = `<header><div class="frame bar">
  <div class="brand">${data.logo}EpiScope</div>
  <nav>${[
    ["activity", "Simulator"],
    ["chart-no-axes-combined", "Numerical analysis"],
    ["database", "Data & reports"],
  ]
    .map(
      ([symbol, name], j) =>
        `<button data-page="${j}" aria-current="${state.nav === j ? "page" : "false"}">${icon(symbol, 17)}${name}</button>`,
    )
    .join("")}</nav>
  <div class="right">${square("theme", "Switch theme", state.dark ? "sun" : "moon")}${btn("help", "Model guide", "book-open")}</div>
  </div></header>
  <main class="frame">${state.nav === 0 ? simulator(r, state, data.steps) : state.nav === 1 ? analysis(r, state.tab) : reports(data, state.page)}</main>
  ${guide(data)}<div id="toast" role="status" hidden></div>`;
    for (const b of root.querySelectorAll("[data-page]"))
      b.onclick = () => {
        if (state.busy) return;
        state.nav = +b.dataset.page;
        render();
        root.scrollIntoView({ block: "start" });
      };
    for (const b of root.querySelectorAll("[data-tab]"))
      b.onclick = () => {
        state.tab = +b.dataset.tab;
        render();
      };
    on("theme", () => {
      state.dark = !state.dark;
      root.classList.toggle("dark", state.dark);
      get("theme").innerHTML = icon(state.dark ? "sun" : "moon");
      try {
        localStorage.setItem("episcope-theme", state.dark ? "dark" : "light");
      } catch {}
    });
    on("help", () => get("guide").showModal());
    on("close", () => get("guide").close());
    on("watch", () => {
      get("guide").close();
      setTriggerValue("event", { action: "watch" });
    });
    const menu = (show) => {
      get("downloads").hidden = !show;
      get("export").setAttribute("aria-expanded", show);
    };
    root.onclick = (e) => {
      if (!e.target.closest(".actions")) menu(false);
    };
    root.onkeydown = (e) => {
      if (e.key === "Escape") {
        menu(false);
        if (get("simchart")?.classList.contains("expanded")) get("expand").click();
      }
    };
    on("export", () => menu(get("downloads").hidden));
    for (let id of ["pdf", "report"])
      on(id, () => {
        menu(false);
        download("episcope_report.pdf", r.pdf, true);
      });
    for (let id of ["csv", "results"])
      on(id, () => {
        menu(false);
        download("episcope_simulation.csv", r.csv);
      });
    if (state.nav === 0) setupSimulation();
    if (state.nav === 1 && state.tab === 0) setupComparison();
    if (state.nav === 1 && state.tab === 2)
      disposals.push(
        plot(get("rates"), r, { series: [["rate", "Net change", "violet"]], unit: "People / day" }),
      );
    if (state.nav === 2) setupReports();
  }
  render();
  if (completed && data.error) notice(state.nav === 2 ? "fileerror" : "validation", data.error);
  if (flashed) {
    const toast = get("toast");
    toast.textContent = { run: "Simulation updated", upload: "CSV validated", clear: "Upload cleared" }[
      flashed
    ];
    toast.hidden = false;
    let timeout = setTimeout(() => (toast.hidden = true), 1900);
    disposals.push(() => clearTimeout(timeout));
    if (flashed === "upload") get("uploaded").closest("article").scrollIntoView({ block: "start" });
    if (flashed === "run" && root.clientWidth <= 900) root.scrollIntoView({ block: "start" });
  }
  return cleanup;
}
