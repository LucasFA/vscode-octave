// Save https://docs.octave.org/latest/Function-Index.html locally, then run
// node testing/update-plot-functions.mjs path/to/Function-Index.html
import { readFileSync, writeFileSync } from 'node:fs';

const index = readFileSync(process.argv[2], 'utf8');
const entry = /href="(?:Two|Three)_002dDimensional-Plots\.html#[^"]+"><code>([a-zA-Z_]\w*)<\/code>/g;
const plots = new Set(Array.from(index.matchAll(entry), match => match[1]));
if (!plots.has('stem') || !plots.has('plot3')) {
    throw new Error('Expected both 2-D and 3-D plots in the Octave function index');
}

const path = new URL('../syntaxes/octave.tmLanguage.json', import.meta.url);
const grammar = JSON.parse(readFileSync(path, 'utf8'));
const { octave_support_function: functions, octave_support_external: external } = grammar.repository;

function names(rule) {
    const match = /^\\b\(([\w|]+)\)\\b$/.exec(rule.match);
    if (!match) {
        throw new Error('Unexpected grammar pattern for ' + rule.name);
    }
    return match[1].split('|');
}

// Keep unrelated entries in their original order, including package functions.
const existing = names(functions);
const additions = [...plots].filter(name => !existing.includes(name)).sort();
const remaining = names(external).filter(name => !plots.has(name));
functions.match = '\\b(' + [...existing, ...additions].join('|') + ')\\b';
external.match = '\\b(' + remaining.join('|') + ')\\b';
writeFileSync(path, JSON.stringify(grammar, null, 4));
