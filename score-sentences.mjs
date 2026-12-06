#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { scoreSentences, sentenceModes } from './sentence-scoring.mjs';

const usage = 'Usage: node score-sentences.mjs <predictions.json> --mode <editor|word-composition> [--tool <name>] [--tool-version <version>]';
const hash = data => createHash('sha256').update(data).digest('hex');

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: 'boolean' },
      mode: { type: 'string' },
      tool: { type: 'string' },
      'tool-version': { type: 'string' },
    },
  });
  if (values.help) {
    console.log(usage);
  } else if (positionals.length !== 1 || !sentenceModes.includes(values.mode)) {
    throw new Error(usage);
  } else {
    const [datasetBytes, predictionBytes] = await Promise.all([
      readFile(new URL('./data/sentence-cases.json', import.meta.url)),
      readFile(positionals[0]),
    ]);
    const dataset = JSON.parse(datasetBytes);
    const predictions = JSON.parse(predictionBytes);
    const report = {
      benchmark: { id: dataset.id, version: dataset.version, sha256: hash(datasetBytes) },
      tool: { name: values.tool, version: values['tool-version'] },
      predictionsSha256: hash(predictionBytes),
      ...scoreSentences(dataset, predictions, values.mode),
    };
    console.log(JSON.stringify(report, null, 2));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
