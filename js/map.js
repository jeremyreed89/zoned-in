import { PARCELS, BLOCK_LIST, DISTRICTS, STREETS, AVENUES, GRID, MAP_W, MAP_H, ROAD, TOWN_NAME } from './content/town.js';
import { esc } from './util.js';

function svgMarkup() {
  const { AX, SY } = GRID;
  let s = `<svg class="town" viewBox="0 0 ${MAP_W} ${MAP_H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Zoning map of ${TOWN_NAME}">
  <defs>
    <pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="10" stroke="#1f3a5f" stroke-width="2" opacity=".35"/>
    </pattern>
  </defs>
  <rect width="${MAP_W}" height="${MAP_H}" fill="#e9ecef"/>`;
  // roads
  for (const y of SY) s += `<rect x="0" y="${y - ROAD / 2}" width="${MAP_W}" height="${ROAD}" fill="#5b6470"/>`;
  for (const x of AX) s += `<rect x="${x - ROAD / 2}" y="0" width="${ROAD}" height="${MAP_H}" fill="#5b6470"/>`;
  // parcels
  for (const p of PARCELS) {
    const d = DISTRICTS[p.district];
    s += `<g class="parcel" data-id="${p.id}">
      <rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" fill="${d.color}" stroke="#4a4a4a" stroke-width="1.5"/>
      ${p.overlay ? `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" fill="url(#hatch)" pointer-events="none"/>` : ''}
      <rect class="sel" x="${p.x + 2}" y="${p.y + 2}" width="${p.w - 4}" height="${p.h - 4}" fill="none" stroke="#0057ff" stroke-width="6" rx="3"/>
      <text x="${p.x + p.w / 2}" y="${p.y + 18}" class="lotnum">${p.num}</text>
    </g>`;
  }
  // district labels per block
  for (const b of BLOCK_LIST) {
    s += `<text x="${b.x + b.w / 2}" y="${b.y + b.h / 2 + 10}" class="dlabel">${esc(b.district)}</text>`;
    if (b.overlay) s += `<text x="${b.x + b.w / 2}" y="${b.y + b.h / 2 + 34}" class="olabel">${esc(b.overlay)}</text>`;
  }
  for (const p of PARCELS) {
    if (p.overlay && !BLOCK_LIST.find((b) => `${b.r}-${b.c}` === p.block && b.overlay)) {
      s += `<text x="${p.x + p.w / 2}" y="${p.y + p.h - 14}" class="olabel">${esc(p.overlay)}</text>`;
    }
  }
  // street names
  STREETS.forEach((n, i) => {
    for (let c = 0; c < 3; c++) {
      s += `<text x="${(AX[c] + AX[c + 1]) / 2}" y="${SY[i] + 6}" class="street">${esc(n)}</text>`;
    }
  });
  AVENUES.forEach((n, i) => {
    for (let r = 0; r < 5; r += 2) {
      const cy = (SY[r] + SY[r + 1]) / 2;
      s += `<text x="${AX[i]}" y="${cy}" class="street" transform="rotate(-90 ${AX[i]} ${cy})" dy="6">${esc(n)}</text>`;
    }
  });
  s += `<text x="${MAP_W - 50}" y="${MAP_H - 40}" class="north">N ↑</text></svg>`;
  return s;
}

/**
 * Render an interactive map.
 * opts.onTap(parcel)   called when a parcel is tapped
 * opts.zoom            starting zoom (1 = fit width)
 */
export function mountMap(el, opts = {}) {
  let zoom = opts.zoom || 1;
  el.innerHTML = `
    <div class="map-wrap">
      <div class="map-tools">
        <button type="button" data-z="-1" aria-label="Zoom out">−</button>
        <button type="button" data-z="0" aria-label="Fit">Fit</button>
        <button type="button" data-z="1" aria-label="Zoom in">+</button>
        <button type="button" class="legend-btn">Legend</button>
      </div>
      <div class="map-scroll"><div class="map-inner">${svgMarkup()}</div></div>
      <div class="legend hidden">${legendHTML()}</div>
    </div>`;
  const inner = el.querySelector('.map-inner');
  const scroller = el.querySelector('.map-scroll');
  const apply = () => { inner.style.width = zoom * 100 + '%'; };
  apply();
  el.querySelectorAll('[data-z]').forEach((b) =>
    b.addEventListener('click', () => {
      const z = +b.dataset.z;
      const cx = (scroller.scrollLeft + scroller.clientWidth / 2) / scroller.scrollWidth;
      const cy = (scroller.scrollTop + scroller.clientHeight / 2) / scroller.scrollHeight;
      zoom = z === 0 ? 1 : Math.min(4, Math.max(1, zoom * (z > 0 ? 1.5 : 1 / 1.5)));
      apply();
      scroller.scrollLeft = cx * scroller.scrollWidth - scroller.clientWidth / 2;
      scroller.scrollTop = cy * scroller.scrollHeight - scroller.clientHeight / 2;
    })
  );
  el.querySelector('.legend-btn').addEventListener('click', () => el.querySelector('.legend').classList.toggle('hidden'));
  el.querySelector('svg').addEventListener('click', (e) => {
    const g = e.target.closest('.parcel');
    if (!g) return;
    const p = PARCELS.find((x) => x.id === g.dataset.id);
    select(p.id);
    opts.onTap && opts.onTap(p);
  });
  function select(id) {
    el.querySelectorAll('.parcel.selected').forEach((g) => g.classList.remove('selected'));
    if (id) el.querySelector(`.parcel[data-id="${id}"]`)?.classList.add('selected');
  }
  return { select };
}

export function legendHTML() {
  return `<div class="legend-grid">${Object.entries(DISTRICTS)
    .map(([k, d]) => `<div class="lg"><span class="sw" style="background:${d.color}"></span><b>${esc(k)}</b><span>${esc(d.group)}</span></div>`)
    .join('')}<div class="lg"><span class="sw hatch"></span><b>Hatched</b><span>Overlay or SUP</span></div></div>`;
}
