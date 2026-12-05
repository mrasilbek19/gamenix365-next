const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const vm = require('node:vm');
const moduleData = { exports: {} };
const code = ts.transpileModule(fs.readFileSync('libs/date.ts', 'utf8'), {
	compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
vm.runInNewContext(code, { exports: moduleData.exports, module: moduleData, Intl, Date });
const { formatDate, formatDateTime, formatRelativeDate } = moduleData.exports;
const value = new Date('2026-10-11T12:30:00Z');
const original = value.toISOString();
assert.match(formatDate(value, 'en'), /Oct/);
assert.match(formatDate(value, 'kr'), /2026년 10월 11일/);
assert.match(formatDate(value, 'ru'), /окт/);
assert.equal(formatDate(value, 'kr'), formatDate(value, 'ko'));
assert.equal(formatDate(value, 'unknown'), formatDate(value, 'en'));
assert.equal(formatDate(value, 'en', { year: 'numeric' }), '2026');
assert.match(formatDateTime(value, 'ru'), /2026/);
const now = new Date('2026-10-15T12:30:00Z').getTime();
assert.equal(formatRelativeDate(value, 'en', now), '4 days ago');
assert.equal(formatRelativeDate(value, 'kr', now), '4일 전');
assert.equal(formatRelativeDate(value, 'ru', now), '4 дня назад');
assert.equal(formatRelativeDate('2026-10-16T12:30:00Z', 'en', now), 'tomorrow');
assert.equal(formatRelativeDate('2026-10-15T12:28:00Z', 'en', now), '2 minutes ago');
assert.equal(formatRelativeDate('2026-10-15T12:30:00Z', 'en', now), 'now');
for (const input of [null, undefined, '', 'invalid']) {
	assert.equal(formatDate(input, 'kr'), '');
	assert.equal(formatDateTime(input, 'ru'), '');
	assert.equal(formatRelativeDate(input, 'en', now), '');
}
assert.equal(value.toISOString(), original);
console.log(
	'PASS English/Korean/Russian dates, relative past/future/minutes, missing/invalid values and unchanged timestamps',
);
