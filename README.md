# Nepalipi Transliteration Benchmark

Compare a Roman-to-Nepali tool against 4,092 fixed word inputs and the same reference spellings used in the published Nepalipi comparison. Run the scorer locally with Node.js 22 or later. It has no package dependencies.

[Published comparison](https://nepalipi.github.io/benchmark.html) · [Nepalipi SDK](https://github.com/Nepalipi/nepalipi)

## Run the benchmark

```sh
git clone --branch v1.0.0 https://github.com/Nepalipi/transliteration-benchmark.git
cd transliteration-benchmark
node examples/adapter.mjs > predictions.json
node score.mjs predictions.json --tool "My tool" --tool-version "1.2.0" > report.json
```

The example adapter demonstrates the file format with one hardcoded reading and empty responses for the remaining cases. Replace its `suggest` function with a call to your tool. The example's report is only a smoke test.

1. For each case in [the test data](data/word-cases.json), send only its `roman` value to the tool. Use one fixed release and configuration, with spelling preferences off.
2. Save an object mapping every case ID to its ranked array of returned spellings. Wrap a single output in a one-element array. Use `[]` for a failure or no suggestions and record actual failures separately. See [one example case](examples/one-case.json).
3. Score the prediction file. The report includes raw counts and rates for each test set, the benchmark version, and SHA-256 hashes of the test data and predictions. Rates are fractions, so `0.5408` is about 54.08%.

Share the release tag, exact tool settings, run date, raw predictions, report, and any failures. Pin each new tool run to the same benchmark tag when comparing versions.

## Test sets

| ID | Inputs | Meaning |
| --- | ---: | --- |
| `balanced-2000` | 2,000 | Source-stratified public sample |
| `public-full` | 4,092 | Original test inputs and seven named inputs from validation |
| `frequent-2000` | 2,000 | Frequent-word test subset |
| `entities-2000` | 2,000 | Named-entity test subset and the seven validation additions |

The sets overlap. Report each separately. The test data preserves the existing case IDs, order, references, categories, and suite membership. The original source manifest hash and selection policy are recorded in the JSON.

## Scoring and interpretation

The scorer trims whitespace, applies Unicode NFC, deduplicates spellings in returned order, and keeps up to five. Any fixed reference can match. First-choice, within-three, and within-five scores count cases with a reference at the corresponding rank. Every case remains in the denominator, including empty responses.

Character error uses Unicode code-point edit distance from the first output to the reference with the smallest normalized distance. The report divides summed edits by summed lengths of the selected references. An empty response contributes the full reference length in edits. `emptyCount` combines failed and empty responses because both use the same prediction format.

The inputs come from public Aksharantar splits and are previously observed. Strict reference agreement can miss legitimate variants. Report results on these sets as regression evidence if you tuned on them. Use a separate evaluation to measure generalization. This release covers isolated words. The website reports editor and sentence diagnostics separately.

## Data attribution and license

[Aksharantar](https://aclanthology.org/2023.findings-emnlp.4/) is by AI4Bharat and the paper's authors. This benchmark uses the Nepali test split plus seven validation entries labeled Wikidata from [the pinned Aksharantar dataset revision](https://huggingface.co/datasets/ai4bharat/Aksharantar/tree/e418c1fc928d9f5393af33268472cf20c1891be8). The original comparison groups repeated Roman inputs and accepts their supplied references. The subset selection was fixed before measuring tools.

The [upstream dataset card](https://huggingface.co/datasets/ai4bharat/Aksharantar#licensing-information) specifies CC BY for manually collected data and CC0 for mined data and existing sources. Those upstream terms apply to the bundled data. The [MIT license](LICENSE) applies to the benchmark code and documentation.

## Verify

```sh
npm test
```

The tests cover ranked matching, alternative references, character error, and invalid or incomplete prediction files. The published comparison identifies the engine releases and dates of saved cloud observations.
