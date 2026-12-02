import { DEFAULTS, runExperiment, validateExperiment, formatValue, toCSV, preset } from './models.js';

const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const COLORS = { main: '#6254b7', comparison: '#d87952', ink: '#26314b', muted: '#737d90', grid: '#e8ebf3', gold: '#ac894b' };
let result;
let selected = 100;
let sliderTimer;

function notice(message = '', error = false) {
  $('notice').hidden = !message;
  $('notice').textContent = message;
  $('notice').classList.toggle('error', error);
}

function attempt(action) {
  try { action(); } catch (error) { notice(error.message, true); }
}

function modelName() { return document.querySelector('input[name=model]:checked').value; }

function readForm() {
  return {
    version: 1, model: modelName(), r: $('rate').value,
    k: modelName() === 'logistic' ? 1 : $('capacity').value,
    x0: $('initial').value, cycles: $('cycles').value,
    compare: $('compare').checked, delta: $('compare').checked ? $('difference').value : DEFAULTS.delta
  };
}

function updateModelUI() {
  const logistic = modelName() === 'logistic';
  $('capacity-field').hidden = logistic;
  $('capacity').disabled = logistic;
  $('rate').max = logistic ? 4 : 5;
  $('rate-slider').max = logistic ? 4 : 5;
  $('rate-note').textContent = `Explore r between 0 and ${logistic ? 4 : 5}.`;
  $('initial').max = logistic ? 1 : 1000000;
  $('initial-note').textContent = logistic ? 'Starting population, normalized from 0 to 1.' : 'Starting population, from 0 to 1,000,000.';
  $('difference-field').hidden = !$('compare').checked;
  $('difference').required = $('compare').checked;
  $('difference').disabled = !$('compare').checked;
}

function setForm(config) {
  document.querySelector(`input[name=model][value=${config.model}]`).checked = true;
  $('rate').value = config.r;
  $('rate-slider').value = config.r;
  $('capacity').value = config.k;
  $('initial').value = config.x0;
  $('cycles').value = config.cycles;
  $('compare').checked = config.compare;
  $('difference').value = config.delta;
  updateModelUI();
}

function run(config = readForm()) {
  clearTimeout(sliderTimer);
  const computed = runExperiment(config);
  result = computed;
  selected = result.config.cycles;
  render();
  notice();
}

function svgElement(name, attributes = {}, text) {
  const element = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
  if (text !== undefined) element.textContent = text;
  return element;
}

function svgBase(width, height, label) {
  const svg = svgElement('svg', { xmlns: NS, viewBox: `0 0 ${width} ${height}`, width, height, role: 'img', 'aria-label': label, 'font-family': 'Segoe UI, system-ui, sans-serif' });
  svg.append(svgElement('title', {}, label), svgElement('rect', { width, height, fill: '#ffffff' }));
  return svg;
}

function bounds(values) {
  let min = Infinity, max = -Infinity;
  for (const value of values) { min = Math.min(min, value); max = Math.max(max, value); }
  const padding = Math.max((max - min) * .08, Math.abs(max) * .02, 0.001);
  return { min: Math.max(0, min - padding), max: max + padding };
}

function chartWidth(id, maximum) {
  const container = $(id);
  const style = getComputedStyle(container);
  return Math.max(280, Math.min(maximum, Math.floor(container.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight))));
}

function axisLabel(value) {
  if (value === 0) return '0';
  return Math.abs(value) < .001 || Math.abs(value) >= 10000 ? value.toExponential(2) : Number(value.toPrecision(4)).toString();
}

function drawTrajectory() {
  const width = chartWidth('trajectory-chart', 960), height = 350;
  const area = { left: 75, right: width - 23, top: 24, bottom: 295 };
  const series = result.comparison ? [...result.primary, ...result.comparison] : result.primary;
  const range = bounds(series);
  const x = cycle => area.left + cycle / result.config.cycles * (area.right - area.left);
  const y = value => area.bottom - (value - range.min) / (range.max - range.min) * (area.bottom - area.top);
  const svg = svgBase(width, height, `${result.config.model === 'logistic' ? 'Logistic' : 'Ricker'} trajectory over ${result.config.cycles} cycles. Selected cycle ${selected}, value ${formatValue(result.primary[selected])}. Inspect exact values with the cycle slider and table.`);
  for (let tick = 0; tick <= 4; tick++) {
    const value = range.min + (range.max - range.min) * tick / 4;
    const yy = y(value);
    svg.append(svgElement('line', { x1: area.left, y1: yy, x2: area.right, y2: yy, stroke: COLORS.grid }), svgElement('text', { x: area.left - 12, y: yy + 5, fill: COLORS.muted, 'font-size': 14, 'text-anchor': 'end' }, axisLabel(value)));
  }
  const tickCount = width < 500 ? 3 : 5;
  const cycles = [...new Set(Array.from({ length: tickCount + 1 }, (_, tick) => Math.round(result.config.cycles * tick / tickCount)))];
  for (const cycle of cycles) svg.append(svgElement('text', { x: x(cycle), y: area.bottom + 27, fill: COLORS.muted, 'font-size': 14, 'text-anchor': 'middle' }, cycle));
  svg.append(svgElement('text', { x: 20, y: 20, fill: COLORS.muted, 'font-size': 14 }, 'x'), svgElement('text', { x: (area.left + area.right) / 2, y: height - 6, fill: COLORS.muted, 'font-size': 14, 'text-anchor': 'middle' }, 'Cycle n'));
  const path = (values, color, dashed) => {
    svg.append(svgElement('polyline', { points: values.map((value, cycle) => `${x(cycle).toFixed(2)},${y(value).toFixed(2)}`).join(' '), fill: 'none', stroke: color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...(dashed ? { 'stroke-dasharray': '6 4' } : {}) }));
  };
  path(result.primary, COLORS.main, false);
  if (result.comparison) path(result.comparison, COLORS.comparison, true);
  svg.append(svgElement('line', { x1: x(selected), y1: area.top, x2: x(selected), y2: area.bottom, stroke: '#b8b0cc', 'stroke-dasharray': '3 4' }));
  svg.append(svgElement('circle', { cx: x(selected), cy: y(result.primary[selected]), r: 4.5, fill: COLORS.main, stroke: '#fff', 'stroke-width': 2 }));
  if (result.comparison) svg.append(svgElement('circle', { cx: x(selected), cy: y(result.comparison[selected]), r: 4.5, fill: COLORS.comparison, stroke: '#fff', 'stroke-width': 2 }));
  $('trajectory-chart').replaceChildren(svg);
}

function drawReturnMap() {
  const width = chartWidth('return-chart', 430), height = 310;
  const area = { left: 64, right: width - 25, top: 20, bottom: 260 };
  const range = bounds(result.comparison ? [...result.primary, ...result.comparison] : result.primary);
  const mapX = value => area.left + (value - range.min) / (range.max - range.min) * (area.right - area.left);
  const mapY = value => area.bottom - (value - range.min) / (range.max - range.min) * (area.bottom - area.top);
  const svg = svgBase(width, height, `Return map: consecutive population values. Selected transition ${Math.max(0, selected - 1)} to ${Math.max(1, selected)}. A dotted diagonal shows equal values.`);
  for (let tick = 0; tick <= 3; tick++) {
    const value = range.min + (range.max - range.min) * tick / 3;
    const xx = mapX(value), yy = mapY(value);
    svg.append(svgElement('line', { x1: area.left, y1: yy, x2: area.right, y2: yy, stroke: COLORS.grid }), svgElement('line', { x1: xx, y1: area.top, x2: xx, y2: area.bottom, stroke: COLORS.grid }));
    svg.append(svgElement('text', { x: xx, y: area.bottom + 24, 'text-anchor': 'middle', fill: COLORS.muted, 'font-size': 12 }, axisLabel(value)), svgElement('text', { x: area.left - 10, y: yy + 4, 'text-anchor': 'end', fill: COLORS.muted, 'font-size': 12 }, axisLabel(value)));
  }
  svg.append(svgElement('line', { x1: mapX(range.min), y1: mapY(range.min), x2: mapX(range.max), y2: mapY(range.max), stroke: '#b5b2c6', 'stroke-dasharray': '5 5' }));
  const drawSeries = (values, color) => {
    const count = Math.min(500, result.config.cycles);
    for (let index = 0; index < count; index++) {
      const cycle = count === 1 ? 0 : Math.round(index * (result.config.cycles - 1) / (count - 1));
      svg.append(svgElement('circle', { cx: mapX(values[cycle]), cy: mapY(values[cycle + 1]), r: 2.5, fill: color, 'fill-opacity': .65 }));
    }
  };
  drawSeries(result.primary, COLORS.main);
  if (result.comparison) drawSeries(result.comparison, COLORS.comparison);
  const cycle = Math.max(0, selected - 1);
  svg.append(svgElement('circle', { cx: mapX(result.primary[cycle]), cy: mapY(result.primary[cycle + 1]), r: 5, fill: COLORS.gold, stroke: '#fff', 'stroke-width': 1.5 }));
  svg.append(svgElement('text', { x: (area.left + area.right) / 2, y: height - 5, 'text-anchor': 'middle', fill: COLORS.muted, 'font-size': 13 }, 'xₙ'), svgElement('text', { x: 18, y: 15, fill: COLORS.muted, 'font-size': 13 }, 'xₙ₊₁'));
  $('return-chart').replaceChildren(svg);
}

function renderTable() {
  const start = Math.max(0, Math.min(selected - 3, result.config.cycles - 6));
  const end = Math.min(result.config.cycles, start + 6);
  const rows = [];
  for (let cycle = start; cycle <= end; cycle++) {
    const row = document.createElement('tr');
    row.classList.toggle('selected', cycle === selected);
    if (cycle === selected) row.setAttribute('aria-current', 'true');
    const values = [cycle, formatValue(result.primary[cycle])];
    if (result.comparison) values.push(formatValue(result.comparison[cycle]));
    for (const value of values) { const cell = document.createElement('td'); cell.textContent = value; row.append(cell); }
    rows.push(row);
  }
  $('orbit-rows').replaceChildren(...rows);
  $('nearby-header').hidden = !result.comparison;
  $('table-description').textContent = `Cycles ${start}–${end}; selected cycle ${selected}.`;
}

function render() {
  const { config, primary, comparison } = result;
  const logistic = config.model === 'logistic';
  $('model-label').textContent = logistic ? 'THE LOGISTIC MAP' : 'THE RICKER MAP';
  // Only fixed, application-authored equation markup is inserted here.
  $('equation').innerHTML = logistic ? 'x<sub>n+1</sub> = r x<sub>n</sub> (1 − x<sub>n</sub>)' : 'x<sub>n+1</sub> = x<sub>n</sub> e<sup>r (1 − x<sub>n</sub> / k)</sup>';
  $('model-description').textContent = logistic ? 'Each result becomes the next starting point.' : 'Growth responds to population density.';
  $('stat-value').textContent = formatValue(primary[selected]);
  $('stat-cycle').textContent = `at cycle ${selected}`;
  $('stat-range').textContent = `${formatValue(Math.min(...primary))} – ${formatValue(Math.max(...primary))}`;
  $('stat-cycles').textContent = config.cycles.toLocaleString('en-US');
  $('stat-separation').textContent = comparison ? formatValue(Math.abs(primary.at(-1) - comparison.at(-1))) : 'Not compared';
  $('separation-note').textContent = comparison ? `|x − nearby x| at cycle ${config.cycles}` : 'enable comparison to explore';
  $('comparison-legend').hidden = !comparison;
  $('inspect').max = config.cycles;
  $('inspect').value = selected;
  $('inspect-label').textContent = selected;
  $('inspect-end').textContent = config.cycles;
  $('parameter-summary').textContent = `r = ${config.r} · x₀ = ${config.x0}${logistic ? '' : ` · k = ${config.k}`}${comparison ? ` · Δ = ${config.delta}` : ''}`;
  $('observation-text').textContent = comparison ? 'Follow both trajectories. Do they stay together, settle into the same pattern, or move apart? The final separation tells you about the last computed cycle.' : 'Try increasing the growth rate. A steady value can give way to oscillations and more intricate patterns.';
  drawTrajectory(); drawReturnMap(); renderTable();
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = filename; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function svgBlob() {
  return new Blob([new XMLSerializer().serializeToString($('trajectory-chart').firstElementChild)], { type: 'image/svg+xml;charset=utf-8' });
}

$('controls').addEventListener('submit', event => { event.preventDefault(); attempt(() => run()); });
document.querySelectorAll('input[name=model]').forEach(input => input.addEventListener('change', () => {
  const logistic = modelName() === 'logistic';
  if (logistic && Number($('rate').value) > 4) $('rate').value = 4;
  if (logistic && Number($('initial').value) > 1) $('initial').value = .1;
  $('rate-slider').value = $('rate').value;
  updateModelUI(); attempt(() => run());
}));
$('compare').addEventListener('change', () => { updateModelUI(); attempt(() => run()); });
$('rate').addEventListener('input', () => { $('rate-slider').value = $('rate').value; });
$('rate-slider').addEventListener('input', () => {
  $('rate').value = $('rate-slider').value;
  clearTimeout(sliderTimer);
  sliderTimer = setTimeout(() => attempt(() => run()), 120);
});
$('inspect').addEventListener('input', () => { selected = Number($('inspect').value); render(); });
document.querySelectorAll('[data-preset]').forEach(button => button.addEventListener('click', () => attempt(() => {
  const config = preset(modelName(), button.dataset.preset);
  setForm(config); run(config);
})));
$('save').addEventListener('click', () => {
  download(new Blob([JSON.stringify(result.config, null, 2) + '\n'], { type: 'application/json' }), `chaos-${result.config.model}.json`);
  notice('Computed experiment saved. Open the JSON file to restore the same parameters.');
});
$('open').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    if (file.size > 64 * 1024) throw new Error('Choose an experiment JSON file smaller than 64 KB.');
    const config = validateExperiment(JSON.parse(await file.text()));
    const computed = runExperiment(config);
    clearTimeout(sliderTimer);
    result = computed; selected = config.cycles;
    setForm(config); render(); notice('Experiment opened. Parameters restored and trajectories recomputed.');
  } catch (error) { notice(`Could not open experiment: ${error.message}`, true); }
  event.target.value = '';
});
$('export-csv').addEventListener('click', () => download(new Blob([toCSV(result)], { type: 'text/csv;charset=utf-8' }), `chaos-${result.config.model}.csv`));
$('export-svg').addEventListener('click', () => download(svgBlob(), `chaos-${result.config.model}.svg`));
$('export-png').addEventListener('click', () => {
  const blob = svgBlob();
  const url = URL.createObjectURL(blob);
  const filename = `chaos-${result.config.model}.png`;
  const svg = $('trajectory-chart').firstElementChild;
  const aspectRatio = svg.height.baseVal.value / svg.width.baseVal.value;
  const image = new Image();
  image.onload = () => {
    const canvas = document.createElement('canvas'); canvas.width = 1920; canvas.height = Math.round(1920 * aspectRatio);
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    canvas.toBlob(output => { if (output) download(output, filename); else notice('PNG export failed. Please try SVG instead.', true); });
  };
  image.onerror = () => { URL.revokeObjectURL(url); notice('PNG export failed. Please try SVG instead.', true); };
  image.src = url;
});
for (const id of ['help', 'more-help']) $(id).addEventListener('click', () => $('guide').showModal());
$('close-guide').addEventListener('click', () => $('guide').close());
$('guide').addEventListener('click', event => {
  if (event.target !== $('guide')) return;
  const bounds = $('guide').getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) $('guide').close();
});

setForm(DEFAULTS);
attempt(() => run(DEFAULTS));
let lastWorkspaceWidth = $('workspace').clientWidth;
new ResizeObserver(entries => {
  const width = entries[0].contentRect.width;
  if (width === lastWorkspaceWidth) return;
  lastWorkspaceWidth = width;
  requestAnimationFrame(() => { if (result) render(); });
}).observe($('workspace'));
