export const MAX_CYCLES = 5000;
export const DEFAULTS = Object.freeze({ version: 1, model: 'logistic', r: 3, k: 1, x0: 0.1, cycles: 100, compare: false, delta: 0.000001 });

function number(value, min, max, label) {
  if (!['number', 'string'].includes(typeof value) || String(value).trim() === '') throw new Error(`${label} must be a number.`);
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) throw new Error(`${label} must be between ${min} and ${max}.`);
  return parsed;
}

export function validateExperiment(value) {
  if (!value || value.version !== 1 || !['logistic', 'ricker'].includes(value.model)) throw new Error('Choose a version 1 Chaos Lab experiment with a logistic or Ricker model.');
  const r = number(value.r, 0, value.model === 'logistic' ? 4 : 5, 'Growth rate r');
  const k = number(value.k, 0.000001, 1000000, 'Carrying capacity k');
  const x0 = number(value.x0, 0, value.model === 'logistic' ? 1 : 1000000, 'Initial value');
  const cycles = number(value.cycles, 1, MAX_CYCLES, 'Cycles');
  if (!Number.isInteger(cycles)) throw new Error('Cycles must be a whole number.');
  if (typeof value.compare !== 'boolean') throw new Error('Compare must be true or false.');
  const delta = number(value.delta, 1e-12, 0.1, 'Initial difference');
  if (value.compare && x0 + delta > (value.model === 'logistic' ? 1 : 1000000)) throw new Error('The comparison starting value (initial value + difference) is outside the model range.');
  return { version: 1, model: value.model, r, k, x0, cycles, compare: value.compare, delta };
}

export function nextValue(model, x, r, k = 1) {
  return model === 'logistic' ? r * x * (1 - x) : x * Math.exp(r * (1 - x / k));
}

export function trajectory(config, initial = config.x0) {
  const values = [initial];
  for (let index = 0; index < config.cycles; index++) {
    const value = nextValue(config.model, values.at(-1), config.r, config.k);
    if (!Number.isFinite(value)) throw new Error(`The model overflowed at cycle ${index + 1}. Try a smaller growth rate or initial value.`);
    values.push(value);
  }
  return values;
}

export function runExperiment(value) {
  const config = validateExperiment(value);
  const primary = trajectory(config);
  const comparison = config.compare ? trajectory(config, config.x0 + config.delta) : null;
  return { config, primary, comparison };
}

export function toCSV(result) {
  const header = result.comparison ? 'cycle,x,nearby_x,absolute_difference' : 'cycle,x';
  return [header, ...result.primary.map((x, index) => result.comparison
    ? `${index},${x},${result.comparison[index]},${Math.abs(x - result.comparison[index])}`
    : `${index},${x}`)].join('\n') + '\n';
}

export function formatValue(value) {
  if (value === 0) return '0';
  if (Math.abs(value) < 0.0001 || Math.abs(value) >= 100000) return value.toExponential(4);
  return Number(value.toPrecision(6)).toString();
}

export function preset(model, name) {
  const rates = model === 'logistic' ? { settle: 2.8, alternate: 3.5, sensitive: 3.9 } : { settle: 0.9, alternate: 2.2, sensitive: 3 };
  if (!(name in rates)) throw new Error('Unknown preset.');
  return { ...DEFAULTS, model, r: rates[name], compare: name === 'sensitive' };
}
