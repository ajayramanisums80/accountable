// Small SVG chart builders shared by the mockups. Static drawings, no library.

function niceMax(v) {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

// Line chart over months. opts: w, h, values, labels, color, area, dark, format, dots, ticks
function lineChart(o) {
  const w = o.w, h = o.h, pad = { l: 56, r: 16, t: 16, b: 30 };
  const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const max = niceMax(Math.max(...o.values) * 1.08);
  const ticks = o.ticks || 4;
  const x = (i) => pad.l + (iw * i) / (o.values.length - 1);
  const y = (v) => pad.t + ih - (ih * v) / max;
  const axis = o.dark ? "rgba(205,216,219,.75)" : BRAND.muted;
  const grid = o.dark ? "rgba(205,216,219,.14)" : BRAND.line;
  let s = `<svg width="100%" viewBox="0 0 ${w} ${h}" role="img" aria-label="${o.label || "Line chart"}">`;
  for (let i = 0; i <= ticks; i++) {
    const v = (max * i) / ticks, yy = y(v);
    s += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${yy}" y2="${yy}" stroke="${grid}" stroke-width="1"/>`;
    s += `<text x="${pad.l - 10}" y="${yy + 4}" text-anchor="end" font-size="11" fill="${axis}" font-family="JetBrains Mono">${(o.format || shortMoney)(v)}</text>`;
  }
  o.labels.forEach((m, i) => {
    s += `<text x="${x(i)}" y="${h - 8}" text-anchor="middle" font-size="11" fill="${axis}" font-family="Instrument Sans">${m}</text>`;
  });
  const pts = o.values.map((v, i) => `${x(i)},${y(v)}`);
  const path = "M" + pts.join(" L");
  if (o.area) {
    const id = "g" + Math.random().toString(36).slice(2, 7);
    s += `<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${o.color}" stop-opacity="${o.dark ? 0.35 : 0.22}"/><stop offset="1" stop-color="${o.color}" stop-opacity="0"/></linearGradient></defs>`;
    s += `<path d="${path} L${x(o.values.length - 1)},${pad.t + ih} L${pad.l},${pad.t + ih} Z" fill="url(#${id})"/>`;
  }
  s += `<path d="${path}" fill="none" stroke="${o.stroke || o.color}" stroke-width="${o.width || 2.5}" stroke-linejoin="round" stroke-linecap="round"/>`;
  if (o.dots !== false) {
    o.values.forEach((v, i) => {
      const last = i === o.values.length - 1;
      s += `<circle cx="${x(i)}" cy="${y(v)}" r="${last ? 5 : 3.5}" fill="${o.dark ? BRAND.midnight : "#fff"}" stroke="${o.stroke || o.color}" stroke-width="2.5"/>`;
    });
  }
  if (o.tooltipIndex != null) {
    const i = o.tooltipIndex, tx = x(i), ty = y(o.values[i]);
    const label = `${o.labels[i]} 2026`, val = money(o.values[i]);
    const bw = 112, bx = Math.min(tx - bw / 2, w - pad.r - bw), by = ty - 58;
    s += `<line x1="${tx}" x2="${tx}" y1="${ty}" y2="${pad.t + ih}" stroke="${axis}" stroke-dasharray="3 3"/>`;
    s += `<rect x="${bx}" y="${by}" width="${bw}" height="44" rx="8" fill="${o.dark ? "#fff" : BRAND.midnight}"/>`;
    s += `<text x="${bx + 12}" y="${by + 18}" font-size="11" fill="${o.dark ? BRAND.muted : BRAND.mist}" font-family="Instrument Sans">${label}</text>`;
    s += `<text x="${bx + 12}" y="${by + 35}" font-size="13" font-weight="600" fill="${o.dark ? BRAND.midnight : "#fff"}" font-family="JetBrains Mono">${val}</text>`;
  }
  return s + "</svg>";
}

// Grouped bars over months. opts: w, h, labels, series: [{name, values, color}], format
function barChart(o) {
  const w = o.w, h = o.h, pad = { l: 34, r: 8, t: 12, b: 30 };
  const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const all = o.series.flatMap((s) => s.values);
  const max = Math.max(o.minMax || 0, Math.ceil(Math.max(...all)));
  const n = o.labels.length, slot = iw / n, gap = o.gap ?? 3;
  const bw = Math.min(o.barWidth || 12, (slot * 0.7 - gap * (o.series.length - 1)) / o.series.length);
  const y = (v) => pad.t + ih - (ih * v) / max;
  const axis = o.dark ? "rgba(205,216,219,.75)" : BRAND.muted;
  const grid = o.dark ? "rgba(205,216,219,.14)" : BRAND.line;
  let s = `<svg width="100%" viewBox="0 0 ${w} ${h}" role="img" aria-label="${o.label || "Bar chart"}">`;
  for (let i = 0; i <= max; i++) {
    const yy = y(i);
    s += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${yy}" y2="${yy}" stroke="${grid}"/>`;
    s += `<text x="${pad.l - 10}" y="${yy + 4}" text-anchor="end" font-size="11" fill="${axis}" font-family="JetBrains Mono">${i}</text>`;
  }
  o.labels.forEach((m, i) => {
    const cx = pad.l + slot * i + slot / 2;
    const groupW = bw * o.series.length + gap * (o.series.length - 1);
    o.series.forEach((se, k) => {
      const v = se.values[i];
      if (!v) return;
      const bx = cx - groupW / 2 + k * (bw + gap), by = y(v);
      const r = Math.min(4, bw / 2);
      s += `<path d="M${bx},${pad.t + ih} V${by + r} Q${bx},${by} ${bx + r},${by} H${bx + bw - r} Q${bx + bw},${by} ${bx + bw},${by + r} V${pad.t + ih} Z" fill="${se.color}"/>`;
    });
    s += `<text x="${cx}" y="${h - 8}" text-anchor="middle" font-size="11" fill="${axis}" font-family="Instrument Sans">${m}</text>`;
  });
  return s + "</svg>";
}
