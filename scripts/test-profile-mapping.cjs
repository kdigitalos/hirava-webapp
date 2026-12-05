const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => {
  module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText, filename);
};
const root = '../src/app/HRMS/Admin/EmployeeManagement/profile-management/_lib/';
const { buildBasicInfoFormFromApi } = require(root + 'profile-from-api.ts');
const { buildBasicInfoPatch } = require(root + 'basic-info-patch.ts');
const row = {
  id: 'mapping-test', employeeCode: 'HIR-9087', firstName: 'Mary Jane', lastName: 'Smith',
  email: null, phone: null, hireDate: null, status: 'ACTIVE', department: null,
  jobTitle: null, user: null, employeeDetails: { accountNumber: 'preserve-test-value', custom: { retained: true } },
};
const form = buildBasicInfoFormFromApi(row);
for (const key of ['personalEmail', 'phoneMasked', 'dateOfJoin', 'country', 'state', 'language', 'timeZone', 'emergencyPhoneMasked']) {
  assert.equal(form[key], '', key + ' must not invent data');
}
assert.equal(form.employeeCode, 'HIR-9087');
const patch = buildBasicInfoPatch(row, form);
assert.equal(patch.firstName, 'Mary Jane');
assert.equal(patch.lastName, 'Smith');
assert.equal(patch.email, null);
assert.equal(patch.hireDate, null);
assert.equal(patch.employeeDetails.accountNumber, 'preserve-test-value');
assert.deepEqual(patch.employeeDetails.custom, { retained: true });
assert.equal(patch.employeeCode, undefined);
assert.throws(() => buildBasicInfoPatch(row, { ...form, dateOfJoin: '31/02/2026' }), /valid date/);
assert.throws(() => buildBasicInfoPatch(row, { ...form, personalEmail: 'invalid' }), /valid email/);
assert.throws(() => buildBasicInfoPatch(row, { ...form, cardName: ' ' }), /required/);
assert.equal(buildBasicInfoPatch(row, { ...form, dateOfJoin: '29/02/2024' }).hireDate, '2024-02-29T00:00:00.000Z');
console.log('Profile mapping checks passed: empty values, identity, retained metadata, dates and validation.');
