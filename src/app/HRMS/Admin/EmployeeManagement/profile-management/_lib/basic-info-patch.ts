import type { ApiEmployeeProfileRow } from './profile-from-api';
import type { ProfileBasicInfoForm } from './profile-cards-data';

export function buildBasicInfoPatch(row: ApiEmployeeProfileRow, form: ProfileBasicInfoForm) {
  const name = form.cardName.trim();
  if (!name) throw new Error('Employee name is required.');
  const email = form.personalEmail.trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.');
  let hireDate: string | null = null;
  if (form.dateOfJoin.trim()) {
    const parts = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(form.dateOfJoin.trim());
    if (!parts) throw new Error('Date of join must use DD/MM/YYYY.');
    const [, day, month, year] = parts;
    const date = new Date(`${year}-${month}-${day}T00:00:00Z`);
    if (!Number.isFinite(date.getTime()) || date.getUTCDate() !== Number(day) || date.getUTCMonth() + 1 !== Number(month)) {
      throw new Error('Enter a valid date of join.');
    }
    hireDate = date.toISOString();
  }
  const originalName = `${row.firstName} ${row.lastName}`.trim();
  const parts = name.split(/\s+/);
  const stored = row.employeeDetails && typeof row.employeeDetails === 'object' && !Array.isArray(row.employeeDetails)
    ? row.employeeDetails as Record<string, unknown> : {};
  return {
    firstName: name === originalName ? row.firstName : parts[0],
    lastName: name === originalName ? row.lastName : parts.slice(1).join(' '),
    email: email || null, phone: form.phoneMasked.trim() || null, hireDate,
    employeeDetails: { ...stored, displayFullName: form.fullName.trim(), displayName: form.displayName.trim(),
      gender: form.gender.trim(), country: form.country.trim(), state: form.state.trim(),
      language: form.language.trim(), timeZone: form.timeZone.trim(), address: form.currentAddressMasked.trim(),
      permanentAddress: form.permanentAddressMasked.trim(), emergencyRelation: form.emergencyRelation.trim(),
      emergencyContactName: form.emergencyNameMasked.trim(), emergencyContactPhone: form.emergencyPhoneMasked.trim() },
  };
}
