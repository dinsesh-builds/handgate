const test = require('node:test');
const assert = require('node:assert/strict');
const hg = require('../handgate.js');

function landmarks(offset) {
  const points = [];
  for (let i = 0; i < 21; i++) {
    points.push({ x: (i % 5) / 5 + (offset || 0), y: Math.floor(i / 5) / 5, z: 0 });
  }
  return points;
}

test('one Euro reduces a single spike', () => {
  const filter = hg.createFilter({ minCutoff: 1, beta: 0.007 });
  filter.filter({ x: 0.5 }, 0);
  const result = filter.filter({ x: 0.9 }, 16);
  assert.ok(result.x > 0.5 && result.x < 0.9);
});

test('confidence gate uses a threshold', () => {
  assert.equal(hg.confidenceGate(40, 35), true);
  assert.equal(hg.confidenceGate(30, 35), false);
  assert.equal(hg.confidenceGate(NaN, 35), false);
});

test('majority gate waits for enough frames', () => {
  assert.equal(hg.majorityGate(['A', 'A', 'B'], 4), null);
  assert.equal(hg.majorityGate(['A', 'A', 'A', 'A'], 4), 'A');
});

test('feature extraction returns 63 values', () => {
  const features = hg.extractFeatures(landmarks(0));
  assert.equal(features.length, 63);
  assert.ok(features.every(Number.isFinite));
});

test('HandGate update combines smoothing and confidence', () => {
  const gate = new hg.HandGate({ threshold: 35 });
  gate.update(landmarks(0), 50, 0);
  const result = gate.update(landmarks(0.001), 50, 16);
  assert.equal(result.valid, true);
  assert.equal(result.confident, true);
  assert.equal(result.features.length, 63);
  assert.equal(gate.push('K'), null);
  gate.push('K');
  gate.push('K');
  assert.equal(gate.push('K'), 'K');
});
