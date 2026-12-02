import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, validateExperiment, nextValue, runExperiment, toCSV, preset, formatValue } from '../public/models.js';

function near(actual, expected, tolerance = 1e-12) { assert.ok(Math.abs(actual - expected) < tolerance, `${actual} differs from ${expected}`); }

test('default parameters and logistic equation preserve the original model', () => {
  const result = runExperiment(DEFAULTS);
  assert.equal(result.primary.length, 101);
  assert.equal(result.primary[0], .1);
  near(result.primary[1], .27);
  near(result.primary[2], .5913);
  assert.equal(result.comparison, null);
  assert.ok(result.primary.every(value => value >= 0 && value <= 1));
});

test('Ricker equation uses carrying capacity and exponential growth', () => {
  near(nextValue('ricker', .1, 3, 1), .1 * Math.exp(2.7));
  near(nextValue('ricker', .5, Math.log(2), 1), .5 * Math.sqrt(2));
  assert.equal(nextValue('ricker', 2, 3, 2), 2);
  assert.equal(nextValue('ricker', 0, 5, 1), 0);
  assert.equal(nextValue('ricker', 10, 0, 1), 10);
});

test('logistic fixed points and boundaries behave correctly', () => {
  assert.equal(nextValue('logistic', 0, 4), 0);
  assert.equal(nextValue('logistic', 1, 4), 0);
  assert.equal(nextValue('logistic', .25, 4), .75);
  assert.equal(nextValue('logistic', .75, 4), .75);
  near(runExperiment({ ...DEFAULTS, r: 2, cycles: 100 }).primary.at(-1), .5);
});

test('comparison changes only the initial state and keeps both full trajectories', () => {
  const config = { ...DEFAULTS, r: 3.9, compare: true };
  const before = structuredClone(config);
  const result = runExperiment(config);
  near(result.comparison[0] - result.primary[0], config.delta);
  assert.equal(result.primary.length, result.comparison.length);
  assert.deepEqual(config, before);
  assert.notDeepEqual(result.primary, result.comparison);
  near(result.comparison[1], 3.9 * (.1 + config.delta) * (1 - (.1 + config.delta)));
});

test('rejects invalid numeric inputs, model names, and comparison domains', () => {
  for (const changes of [
    { r: 4.01 }, { r: -1 }, { r: Infinity }, { r: null }, { r: '' },
    { x0: 1.1 }, { x0: -1 }, { k: 0 }, { k: null }, { cycles: 0 },
    { cycles: 5001 }, { cycles: 2.5 }, { cycles: true }, { model: 'unknown' },
    { version: 2 }, { compare: 'true' }, { delta: 0 }, { delta: .2 },
    { x0: 1, compare: true }, { model: 'ricker', r: 5.1 }
  ]) assert.throws(() => validateExperiment({ ...DEFAULTS, ...changes }));
});

test('JSON round trip is reproducible and ignores unrecognized fields', () => {
  const config = { ...DEFAULTS, model: 'ricker', r: 2.2, k: 5, compare: true };
  const imported = validateExperiment(JSON.parse(JSON.stringify({ ...config, extra: '<script>' })));
  assert.deepEqual(imported, config);
  assert.deepEqual(runExperiment(imported), runExperiment(config));
});

test('supports full-length runs and extreme allowed Ricker values without NaN', () => {
  for (const config of [{ ...DEFAULTS, cycles: 5000, r: 4, compare: true }, { ...DEFAULTS, model: 'ricker', r: 5, x0: 1000000, k: .000001, cycles: 5000 }]) {
    const result = runExperiment(config);
    assert.equal(result.primary.length, 5001);
    assert.ok(result.primary.every(Number.isFinite));
  }
});

test('CSV includes cycle zero and precise comparison differences', () => {
  const simple = runExperiment({ ...DEFAULTS, r: 4, x0: .25, cycles: 1 });
  assert.equal(toCSV(simple), 'cycle,x\n0,0.25\n1,0.75\n');
  const compared = runExperiment({ ...DEFAULTS, compare: true, cycles: 1 });
  assert.equal(toCSV(compared).split('\n')[0], 'cycle,x,nearby_x,absolute_difference');
  assert.equal(toCSV(compared).split('\n').length, 4);
});

test('all presets are valid for both models', () => {
  for (const model of ['logistic', 'ricker']) for (const name of ['settle', 'alternate', 'sensitive']) {
    assert.equal(runExperiment(preset(model, name)).primary.length, 101);
  }
  assert.throws(() => preset('logistic', 'unknown'));
});

test('formatting handles zero, small values, and large values', () => {
  assert.equal(formatValue(0), '0');
  assert.equal(formatValue(.123456789), '0.123457');
  assert.equal(formatValue(.0000001), '1.0000e-7');
  assert.equal(formatValue(1000000), '1.0000e+6');
});
