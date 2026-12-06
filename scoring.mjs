const normalize = text => text.trim().normalize('NFC');

export function levenshtein(left, right) {
  const a = [...left];
  const b = [...right];
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + Number(a[i - 1] !== b[j - 1]));
    }
    row = next;
  }
  return row[b.length];
}

function scoreCase(candidates, references) {
  const ranked = [...new Set(candidates.map(normalize).filter(Boolean))].slice(0, 5);
  const matchRank = ranked.findIndex(candidate => references.includes(candidate)) + 1;
  const closest = references
    .map(reference => ({ edits: levenshtein(ranked[0] || '', reference), characters: [...reference].length }))
    .sort((a, b) => a.edits / a.characters - b.edits / b.characters)[0];

  return {
    ...closest,
    first: matchRank === 1,
    withinThree: matchRank > 0 && matchRank <= 3,
    withinFive: matchRank > 0,
    empty: ranked.length === 0,
  };
}

export function scorePredictions(dataset, predictions) {
  if (!predictions || typeof predictions !== 'object' || Array.isArray(predictions)) {
    throw new Error('Predictions must be a JSON object keyed by case ID.');
  }

  const scores = new Map(dataset.cases.map(({ id, references }) => {
    const candidates = predictions[id];
    if (!Object.hasOwn(predictions, id)) {
      throw new Error(`Missing prediction for ${id}. Use [] for an empty response or failure.`);
    }
    if (!Array.isArray(candidates) || candidates.some(candidate => typeof candidate !== 'string')) {
      throw new Error(`Expected an array of strings for ${id}.`);
    }
    return [id, scoreCase(candidates, references)];
  }));

  for (const id of Object.keys(predictions)) {
    if (!scores.has(id)) throw new Error(`Unknown case ID: ${id}.`);
  }

  return dataset.suites.map(({ id, label, caseIds }) => {
    const rows = caseIds.map(caseId => scores.get(caseId));
    const n = rows.length;
    const firstCount = rows.filter(row => row.first).length;
    const withinThreeCount = rows.filter(row => row.withinThree).length;
    const withinFiveCount = rows.filter(row => row.withinFive).length;
    const edits = rows.reduce((total, row) => total + row.edits, 0);
    const referenceCharacters = rows.reduce((total, row) => total + row.characters, 0);
    return {
      id, label, n, firstCount, withinThreeCount, withinFiveCount,
      first: firstCount / n, withinThree: withinThreeCount / n, withinFive: withinFiveCount / n,
      edits, referenceCharacters, cer: edits / referenceCharacters,
      emptyCount: rows.filter(row => row.empty).length,
    };
  });
}
