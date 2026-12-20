// Canvas-free interactive plots. Data points come from the Python solver or validated CSV.
const fmt = (v, d = 0) => v.toLocaleString("en-US", { maximumFractionDigits: d });
const precise = (v) =>
  v === 0 ? "0" : Math.abs(v) < 0.001 ? v.toExponential(3) : fmt(v, Math.abs(v) >= 100 ? 2 : 5);
const icon = (name, w = 18) =>
  `<svg class="ico" width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const groups = [
  ["S", "Susceptible", "blue"],
  ["I", "Infected", "red"],
  ["R", "Recovered", "green"],
];
function legend(series) {
  return `<div class="legend">${series.map(([, name, c, dash]) => `<span><i class="${dash ? "dash" : ""}" style="--c:var(--${c})"></i>${name}</span>`).join("")}</div>`;
}
function plot(
  el,
  data,
  {
    series = groups,
    total = 0,
    percent = false,
    peak = false,
    unit = "People",
    points = false,
    onSelect,
  } = {},
) {
  let times = data.t,
    last = times.length - 1;
  let svg = el.querySelector("svg");
  let scale = percent ? 100 / total : 1;
  let values = series.map(([k]) => data[k]);
  let max = total ? total * scale : Math.max(0, ...values.map((a) => Math.max(...a)));
  let min = total ? 0 : Math.min(0, ...values.map((a) => Math.min(...a)));
  if (max === min) max = 1;
  let decimals = total && total < 20 && !percent ? 2 : 1;
  const show = (v) =>
    !total && Math.abs(v) > 0 && Math.abs(v) < 0.001
      ? precise(v)
      : fmt(v * scale, points ? 4 : total ? decimals : 4) + (percent ? "%" : "");
  let geometry;
  function draw() {
    let w = Math.floor(el.clientWidth),
      h = Math.floor(el.clientHeight);
    if (w < 100 || h < 120) return;
    const small = w < 530;
    const left = small ? 51 : 77,
      right = w - (small ? 17 : 21),
      top = peak ? 40 : small ? 25 : 16,
      bottom = h - 46;
    let high = max,
      low = min,
      ny = 5;
    if (!total || max < 10 || max % 5 !== 0) {
      const span = (max - min) / 5,
        base = 10 ** Math.floor(Math.log10(span));
      const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((a) => a * base >= span) * base;
      high = Math.ceil(max / step) * step;
      low = Math.floor(min / step) * step;
      ny = Math.round((high - low) / step);
    }
    const x = (t) => left + ((t - times[0]) / (times[last] - times[0])) * (right - left);
    const y = (v) => bottom - ((v * scale - low) / (high - low)) * (bottom - top);
    const label = (a, b, s, anchor = "middle", more = "") =>
      `<text x="${a}" y="${b}" text-anchor="${anchor}" ${more}>${s}</text>`;
    let parts = [];
    for (let k = 0; k <= ny; k++) {
      let v = low + ((high - low) * k) / ny,
        b = y(v / scale);
      let labelText =
        v !== 0 && high - low < 0.001
          ? v.toExponential(1)
          : (small && Math.abs(v) >= 1000) || Math.abs(v) >= 1e6
            ? Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(v)
            : fmt(v, Math.max(2, Math.min(8, 1 - Math.floor(Math.log10(high - low)))));
      parts.push(
        `<path d="M${left} ${b}H${right}" class="gridline ${Math.abs(v) < 1e-8 ? "axis" : ""}"/>`,
        label(left - 10, b + 4, labelText + (percent ? "%" : ""), "end"),
      );
    }
    const span = times[last] - times[0];
    const slots = Math.max(2, Math.floor((right - left) / (points ? 88 : small ? 60 : 65)));
    let tick = [
      1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 15, 20, 25, 30, 40, 45, 50, 60, 75, 90, 100, 120, 150, 180, 200,
    ].find((a) => span / a <= slots && (span % a === 0 || span % a >= a * 0.72));
    if (!tick || span <= 3 || span / tick < 2) tick = span / Math.min(slots, 5);
    if (points && (times[last] > 9999 || span < 0.0001)) tick = span;
    let ticks = [times[0]];
    for (let j = 1; j < slots + 1 && j * tick < span - 0.65 * tick; j++) ticks.push(times[0] + j * tick);
    ticks.push(times[last]);
    for (let t of ticks)
      parts.push(
        label(
          x(t),
          bottom + 21,
          fmt(t, points ? 6 : span < 0.1 ? 6 : span < 4 ? 2 : 1),
          t === times[last] && points ? "end" : t === times[0] && points ? "start" : "middle",
        ),
      );
    parts.push(label((left + right) / 2, h - 3, "Time (days)", "middle", 'class="axislabel"'));
    if (!small)
      parts.push(
        label(
          0,
          0,
          percent ? "Population (%)" : unit,
          "middle",
          `class="axislabel" transform="translate(13 ${(top + bottom) / 2}) rotate(-90)"`,
        ),
      );
    else parts.push(label(3, 10, percent ? "%" : unit, "start", 'class="smallunit"'));
    const paths = values.map((arr) =>
      arr.map((v, j) => `${j ? "L" : "M"}${x(times[j]).toFixed(2)},${y(v).toFixed(2)}`).join(""),
    );
    if (total && !points) {
      paths.forEach((path, k) => {
        let id = el.id + "area" + k;
        parts.push(
          `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--${series[k][2]})" stop-opacity="${k === 1 ? 0.14 : 0.085}"/><stop offset="100%" stop-color="var(--${series[k][2]})" stop-opacity=".005"/></linearGradient></defs><path d="${path} L${right},${bottom} H${left} Z" fill="url(#${id})"/>`,
        );
      });
    }
    paths.forEach((path, k) => {
      const color = `var(--${series[k][2]})`;
      parts.push(
        `<path d="${path}" fill="none" stroke="${color}" stroke-linejoin="round" stroke-linecap="round" stroke-width="${small ? 2.3 : 2.9}" ${series[k][3] ? 'stroke-dasharray="7 6"' : ""}/>`,
      );
      if (points && last < 100)
        values[k].forEach((v, j) =>
          parts.push(`<circle cx="${x(times[j])}" cy="${y(v)}" r="2.25" fill="${color}"/>`),
        );
    });
    if (peak) {
      const day = times[data.peak],
        xp = x(day),
        yp = y(data.I[data.peak]),
        a = Math.max(small ? 103 : left + 50, Math.min(xp, right - 53));
      parts.push(
        `<path d="M${a} 27 L${xp} ${top - 2} V${bottom}" stroke="var(--red)" stroke-dasharray="4 4" opacity=".7" fill="none"/>
    <circle cx="${xp}" cy="${yp}" r="8.5" fill="var(--red)" opacity=".19"/>
    <circle cx="${xp}" cy="${yp}" r="5.3" fill="var(--red)" stroke="var(--paper)" stroke-width="2"/>
    <rect x="${a - 57}" y="2" width="114" height="25" rx="7" fill="var(--redbg)"/>`,
        label(a, 19, `Peak · Day ${fmt(day, 2)}`, "middle", 'class="peak"'),
      );
    }
    svg.innerHTML = parts.join("") + '<g class="timeline"></g><g class="cursor"></g>';
    geometry = { left, right, top, bottom, x, y, w };
    if (el.dataset.time) el.mark(+el.dataset.time);
  }
  let selected = data.peak ?? 0;
  const tip = el.querySelector(".tip");
  function inspect(j) {
    if (!geometry) return;
    selected = Math.max(0, Math.min(last, j));
    const { x, y, top, bottom, w } = geometry,
      px = x(times[selected]);
    svg.querySelector(".cursor").innerHTML =
      `<path d="M${px} ${top} V${bottom}" stroke="var(--muted)" stroke-dasharray="3 3"/>` +
      values
        .map(
          (a, k) =>
            `<circle cx="${px}" cy="${y(a[selected])}" r="4.5" fill="var(--${series[k][2]})" stroke="var(--paper)" stroke-width="2"/>`,
        )
        .join("");
    tip.hidden = false;
    tip.innerHTML =
      `<b>Day ${fmt(times[selected], 6)}</b>` +
      values
        .map(
          (a, k) =>
            `<div><span style="--c:var(--${series[k][2]});color:var(--c)">${series[k][1]}</span><strong>${show(a[selected])}</strong></div>`,
        )
        .join("");
    tip.style.left =
      Math.max(1, px + tip.offsetWidth + 15 > w ? px - tip.offsetWidth - 14 : px + 14) + "px";
    tip.style.top = top + 3 + "px";
  }
  const hide = () => {
    tip.hidden = true;
    svg.querySelector(".cursor")?.replaceChildren();
  };
  el.onpointermove = (e) => {
    if (!geometry) return;
    let { x, left, right } = geometry,
      px = e.clientX - el.getBoundingClientRect().left;
    if (px < left - 3 || px > right + 3) return hide();
    let a = 0,
      b = last;
    while (a + 1 < b) {
      let j = (a + b) >> 1;
      if (x(times[j]) < px) a = j;
      else b = j;
    }
    inspect(Math.abs(x(times[a]) - px) < Math.abs(x(times[b]) - px) ? a : b);
  };
  el.onpointerdown = (event) => {
    el.onpointermove(event);
    if (!tip.hidden) onSelect?.(selected);
  };
  el.onpointerleave = el.onblur = hide;
  el.onkeydown = (e) => {
    if (e.key === "Escape") return hide();
    if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      inspect({ ArrowLeft: selected - 1, ArrowRight: selected + 1, Home: 0, End: last }[e.key]);
      onSelect?.(selected);
    }
  };
  el.mark = (j) => {
    el.dataset.time = String(j);
    if (onSelect) selected = j;
    if (!geometry) return;
    const { x, y, top, bottom } = geometry,
      px = x(times[j]);
    svg.querySelector(".timeline").innerHTML =
      j === last && !onSelect
        ? ""
        : `<path d="M${px} ${top} V${bottom}" stroke="var(--muted)" stroke-dasharray="3 3"/>` +
          values
            .map(
              (a, k) =>
                `<circle cx="${px}" cy="${y(a[j])}" r="4.5" fill="var(--${series[k][2]})" stroke="var(--paper)" stroke-width="2"/>`,
            )
            .join("");
  };
  const observer = new ResizeObserver(() => {
    hide();
    draw();
  });
  observer.observe(el);
  draw();
  return () => observer.disconnect();
}
