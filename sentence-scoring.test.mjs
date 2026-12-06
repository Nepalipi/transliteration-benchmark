import assert from 'node:assert/strict';
import test from 'node:test';
import { scoreSentences } from './sentence-scoring.mjs';

const dataset = {
  tokens: ['ghar', 'gaye', 'thiyo'],
  cases: [
    { id: 's1', category: 'home', roman: '"ghar  gaye."', references: ['"घर  गए।"'] },
    { id: 's2', category: 'work', roman: '2.5 thiyo.', references: ['2.5 थियो।'] },
  ],
};

test('scores captured text with the original whitespace rules', () => {
  const report = scoreSentences(dataset, {
    s1: { text: '  "घर गए।"  ' },
    s2: { text: '\u00852.5 थियो।\u0085' },
  }, 'editor');
  assert.equal(report.summary.exactCount, 1);
  assert.equal(report.summary.wordEdits, 0);
  assert.equal(report.summary.characterEdits, 1);
  assert.equal(report.categories.home.cer, 1 / [...dataset.cases[0].references[0]].length);
});

test('composes the first nonempty candidate and retains punctuation, spacing, and failures', () => {
  const report = scoreSentences(dataset, {
    ghar: { candidates: [' ', ' घर ', 'घरै'] },
    gaye: { candidates: ['गए'] },
    thiyo: { candidates: [], error: 'timeout' },
  }, 'word-composition');
  assert.equal(report.outputs[0].actual, '"घर  गए।"');
  assert.equal(report.outputs[1].actual, '2.5 ।');
  assert.equal(report.outputs[1].error, 'thiyo: timeout');
  assert.equal(report.summary.n, 2);
  assert.equal(report.summary.errors, 1);
  assert.equal(report.summary.exactCount, 1);
});

test('rejects missing and malformed predictions for either mode', () => {
  assert.throws(() => scoreSentences(dataset, {}, 'editor'), /Missing prediction for s1/);
  assert.throws(() => scoreSentences(dataset, { s1: { text: [] } }, 'editor'), /text string/);
  assert.throws(() => scoreSentences(dataset, { ghar: { candidates: 'घर' } }, 'word-composition'), /candidates array/);
  assert.throws(() => scoreSentences(dataset, {}, undefined), /Choose a mode/);
});
