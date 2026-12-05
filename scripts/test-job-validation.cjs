const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, filename);
const { validateJobAmounts, jobRequestError } = require('../src/features/jobs/job-validation.ts');
const errors = validateJobAmounts({ salary_min: '20000', salary_max: '10000', currency: 'rupees' });
assert.match(errors.salary_max, /Maximum salary must/);
assert.match(errors.currency, /INR/);
assert.deepEqual(validateJobAmounts({ salary_min: '20000', salary_max: '30000', currency: ' inr ' }), {});
assert.deepEqual(validateJobAmounts({ salary_min: '20000', salary_max: '20000', currency: 'INR' }), {});
assert.deepEqual(validateJobAmounts({}), {});
assert.match(validateJobAmounts({ budget: 0 }).currency, /when you enter a budget or salary/);
const labels = { currency: 'Currency', salary_max: 'Maximum salary', no_of_openings: 'Openings' };
const server = jobRequestError([
  { loc: ['body', 'job_details', 'currency'], type: 'string_pattern_mismatch', msg: "String should match pattern '^[A-Z]{3}$'" },
  { loc: ['body', 'job_details'], type: 'value_error', msg: 'Value error, Maximum salary cannot be less than minimum salary' },
], labels);
assert.match(server.message, /Currency: Enter a three-letter/);
assert.doesNotMatch(server.message, /pattern|Value error|\^\[/);
assert.match(server.fields.salary_max, /must be at least/);
assert.match(jobRequestError([{ loc: ['body', 'job_details', 'no_of_openings'], type: 'less_than_equal', ctx: { le: 100000 } }], labels).message, /Openings: Enter 100000 or less/);
assert.match(jobRequestError([{loc: ['body'], msg: 'internal schema terminology'}], labels).message, /Review the form/);
console.log('Job validation checks passed: both screenshot errors, optional/zero amounts, lowercase, equal salaries and readable API errors.');
