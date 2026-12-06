import assert from 'node:assert/strict';
import test from 'node:test';
import { scorePredictions } from './scoring.mjs';

const dataset = {
  cases: [
    { id: 'a', references: ['क'] },
    { id: 'b', references: ['क', 'ख़'] },
    { id: 'c', references: ['क'] },
    { id: 'd', references: ['क'] },
  ],
  suites: [{ id: 'all', caseIds: ['a', 'b', 'c', 'd'] }],
};

const predictions = {
  a: [' क '],
  b: ['', 'ग', ' ग ', 'घ', 'ख़'],
  c: ['ख', 'ग', 'घ', 'ङ', 'क'],
  d: [],
};

test('scores distinct ranked spellings, NFC equivalents, and empty responses', () => {
  const [scores] = scorePredictions(dataset, predictions);
  assert.equal(scores.n, 4);
  assert.equal(scores.firstCount, 1);
  assert.equal(scores.withinThreeCount, 2);
  assert.equal(scores.withinFiveCount, 3);
  assert.equal(scores.emptyCount, 1);
  assert.equal(scores.edits, 3);
  assert.equal(scores.referenceCharacters, 4);
  assert.equal(scores.cer, 0.75);
});

test('rejects missing, unknown, and malformed predictions', () => {
  assert.throws(() => scorePredictions(dataset, {}), /Missing prediction for a/);
  assert.throws(() => scorePredictions(dataset, { ...predictions, e: [] }), /Unknown case ID: e/);
  assert.throws(() => scorePredictions(dataset, { ...predictions, a: ['क', null] }), /array of strings for a/);
});
