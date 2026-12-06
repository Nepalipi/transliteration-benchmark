import { readFile } from 'node:fs/promises';

const load = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const { cases } = await load('../data/word-cases.json');
const example = await load('./one-case.json');

// Replace this demonstration with your tool call. Use only the Roman input
// and preserve the order of returned suggestions. Log failures to stderr.
const suggest = roman => roman === 'pariskrit' ? example.nep1 : [];
const predictions = {};
for (const { id, roman } of cases) {
  try {
    predictions[id] = await suggest(roman);
  } catch (error) {
    console.error(`${id}: ${error.message}`);
    predictions[id] = [];
  }
}
console.log(JSON.stringify(predictions));
