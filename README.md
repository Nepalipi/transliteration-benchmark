# Nepalipi Transliteration Benchmark

Compare a Roman-to-Nepali tool on 4,092 fixed word inputs and 120 long everyday sentences from the published Nepalipi comparison. Run both scorers locally with Node.js 22 or later. They have no package dependencies.

[Published comparison](https://nepalipi.github.io/benchmark.html) · [Nepalipi SDK](https://github.com/Nepalipi/nepalipi)

## Run the word benchmark

```sh
git clone --branch v1.1.0 https://github.com/Nepalipi/transliteration-benchmark.git
cd transliteration-benchmark
node examples/adapter.mjs > predictions.json
node score.mjs predictions.json --tool "My tool" --tool-version "1.2.0" > report.json
```

The example adapter demonstrates the file format with one hardcoded reading and empty responses for the remaining cases. Replace its `suggest` function with a call to your tool. The example's report is only a smoke test.

1. For each case in [the test data](data/word-cases.json), send only its `roman` value to the tool. Use one fixed release and configuration, with spelling preferences off.
2. Save an object mapping every case ID to its ranked array of returned spellings. Wrap a single output in a one-element array. Use `[]` for a failure or no suggestions and record actual failures separately. See [one example case](examples/one-case.json).
3. Score the prediction file. The report includes raw counts and rates for each test set, the benchmark version, and SHA-256 hashes of the test data and predictions. Rates are fractions, so `0.5408` is about 54.08%.

Share the release tag, exact tool settings, run date, raw predictions, report, and any failures. Pin each new tool run to the same benchmark tag when comparing versions.

## Word test sets

| ID | Inputs | Meaning |
| --- | ---: | --- |
| `balanced-2000` | 2,000 | Source-stratified public sample |
| `public-full` | 4,092 | Original test inputs and seven named inputs from validation |
| `frequent-2000` | 2,000 | Frequent-word test subset |
| `entities-2000` | 2,000 | Named-entity test subset and the seven validation additions |

The sets overlap. Report each separately. The test data preserves the existing case IDs, order, references, categories, and suite membership. The original source manifest hash and selection policy are recorded in the JSON.

## Word scoring and interpretation

The scorer trims whitespace, applies Unicode NFC, deduplicates spellings in returned order, and keeps up to five. Any fixed reference can match. First-choice, within-three, and within-five scores count cases with a reference at the corresponding rank. Every case remains in the denominator, including empty responses.

Character error uses Unicode code-point edit distance from the first output to the reference with the smallest normalized distance. The report divides summed edits by summed lengths of the selected references. An empty response contributes the full reference length in edits. `emptyCount` combines failed and empty responses because both use the same prediction format.

The inputs come from public Aksharantar splits and are previously observed. Strict reference agreement can miss legitimate variants. Report results on these sets as regression evidence if you tuned on them. Use a separate evaluation to measure generalization.

## Run the long-sentence benchmark

[The sentence data](data/sentence-cases.json) includes 120 fixed scenarios across 12 categories, containing 2,629 Roman tokens and 1,252 distinct Roman inputs. It records the frozen source manifest hash. Use the same release and settings throughout, with personal preferences off.

Choose the mode that matches how you collected the output:

- **Editor.** Start each case in a fresh empty editor, type its `roman` string as a user would, accept the tool’s default choices, and capture the final text. Prepare a JSON object keyed by all 120 case IDs, for example `{ "long-001": { "text": "बिहान …" } }`. Enter an empty string on complete failure. Add an optional `error` string to record a capture error.
- **Word composition.** Generate one ranked candidate list per entry in `tokens`. Prepare a JSON object keyed by all 1,252 tokens, for example `{ "bihan": { "candidates": ["बिहान"] } }`. Use an empty candidate array for an empty response, with an optional `error` string for a failure. The scorer inserts each token’s first nonempty NFC-normalized suggestion, preserving the original spaces, digits, and punctuation. It maps periods in the Roman input to danda except immediately after a digit. Partial and empty outputs stay in the results.

```sh
node score-sentences.mjs sentence-predictions.json --mode editor --tool "My tool" --tool-version "1.2.0" > sentence-report.json
node score-sentences.mjs token-predictions.json --mode word-composition > composition-report.json
```

The report includes the mode, data and prediction hashes, per-case outputs, and exact match, word error rate (WER), and character error rate (CER) overall and by category. Exact match compares the full trimmed, NFC-normalized strings. WER and CER divide pooled Levenshtein edits by the total number of reference words or code points. Words are split on whitespace. The error rates may exceed 100% when outputs contain extra text.

The published comparison measures Nepalipi 2.4.8 by typing through the editor, and the other eight providers by isolated-word composition. Keep those modes visible when comparing results. These project-authored scenarios were fixed before measurement and previously observed. They are useful for regression checks and do not estimate typing accuracy on representative user traffic.

## Data attribution and license

[Aksharantar](https://aclanthology.org/2023.findings-emnlp.4/) is by AI4Bharat and the paper's authors. This benchmark uses the Nepali test split plus seven validation entries labeled Wikidata from [the pinned Aksharantar dataset revision](https://huggingface.co/datasets/ai4bharat/Aksharantar/tree/e418c1fc928d9f5393af33268472cf20c1891be8). The original comparison groups repeated Roman inputs and accepts their supplied references. The subset selection was fixed before measuring tools.

The [upstream dataset card](https://huggingface.co/datasets/ai4bharat/Aksharantar#licensing-information) specifies CC BY for manually collected data and CC0 for mined data and existing sources. Those terms apply to the bundled Aksharantar word data. The sentence scenarios were authored for Nepalipi’s long-sentence comparison. The [MIT license](LICENSE) applies to the benchmark code and documentation.

## Verify

```sh
npm test
```

The tests cover ranked matching, alternative references, sentence composition and scoring, and invalid or incomplete prediction files. The published comparison identifies the engine releases and dates of saved cloud observations.
