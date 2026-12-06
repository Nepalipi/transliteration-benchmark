import { levenshtein } from './scoring.mjs';

// Match Python's str.strip() and str.split() in the original sentence scorer.
const normalize = text => text.replace(/^[\p{White_Space}\u001c-\u001f]+|[\p{White_Space}\u001c-\u001f]+$/gu, '').normalize('NFC');
const words = text => text ? text.split(/[\p{White_Space}\u001c-\u001f]+/u) : [];

export const sentenceModes = ['editor', 'word-composition'];

function validatePredictions(predictions, keys, field, validValue, description) {
  if (!predictions || typeof predictions !== 'object' || Array.isArray(predictions)) {
    throw new Error('Predictions must be a JSON object.');
  }
  for (const key of keys) {
    if (!Object.hasOwn(predictions, key)) throw new Error(`Missing prediction for ${key}.`);
    const value = predictions[key];
    if (!value || !validValue(value[field])) {
      throw new Error(`Expected an object with ${description} for ${key}.`);
    }
    if (value.error != null && typeof value.error !== 'string') {
      throw new Error(`Expected a string or null for the error at ${key}.`);
    }
  }
  for (const key of Object.keys(predictions)) {
    if (!keys.has(key)) throw new Error(`Unknown prediction key: ${key}.`);
  }
}

function compose(roman, predictions) {
  const errors = [];
  const text = roman.replace(/(?<![0-9])\./g, '।').replace(/[A-Za-z]+/g, token => {
    const { candidates, error } = predictions[token];
    if (error) errors.push(`${token}: ${error}`);
    return candidates.map(normalize).find(Boolean) ?? '';
  });
  return { text, error: errors.join('; ') || null };
}

function summarize(rows) {
  const n = rows.length;
  const exactCount = rows.filter(row => row.exact).length;
  const wordEdits = rows.reduce((total, row) => total + row.wordEdits, 0);
  const referenceWords = rows.reduce((total, row) => total + row.referenceWords, 0);
  const characterEdits = rows.reduce((total, row) => total + row.characterEdits, 0);
  const referenceCharacters = rows.reduce((total, row) => total + row.referenceCharacters, 0);
  return {
    n, exactCount, exact: exactCount / n,
    wordEdits, referenceWords, wer: wordEdits / referenceWords,
    characterEdits, referenceCharacters, cer: characterEdits / referenceCharacters,
    errors: rows.filter(row => row.error).length,
  };
}

export function scoreSentences(dataset, predictions, mode) {
  if (!sentenceModes.includes(mode)) throw new Error(`Choose a mode: ${sentenceModes.join(' or ')}.`);
  const composition = mode === 'word-composition';
  if (composition) {
    validatePredictions(predictions, new Set(dataset.tokens), 'candidates',
      value => Array.isArray(value) && value.every(candidate => typeof candidate === 'string'),
      'a candidates array of strings');
  } else {
    validatePredictions(predictions, new Set(dataset.cases.map(test => test.id)), 'text',
      value => typeof value === 'string', 'a text string');
  }

  const outputs = dataset.cases.map(({ id, roman, references, category }) => {
    const { text, error } = composition ? compose(roman, predictions) : predictions[id];
    const actual = normalize(text);
    const reference = normalize(references[0]);
    const referenceTerms = words(reference);
    return {
      id, category, actual, error: error || null,
      exact: actual === reference,
      wordEdits: levenshtein(words(actual), referenceTerms),
      referenceWords: referenceTerms.length,
      characterEdits: levenshtein(actual, reference),
      referenceCharacters: [...reference].length,
    };
  });

  const categories = [...new Set(outputs.map(row => row.category))];
  return {
    mode,
    summary: summarize(outputs),
    categories: Object.fromEntries(categories.map(category => [
      category, summarize(outputs.filter(row => row.category === category)),
    ])),
    outputs,
  };
}
