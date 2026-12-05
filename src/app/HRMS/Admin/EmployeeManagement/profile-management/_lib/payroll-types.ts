/** JSON stored in `employees.payroll_json` and returned by GET `/api/employees/[id]/payroll`. */

export type PayrollSnapshot = {
  payFrequency: string;
  grossSalary: number | null;
  deductionsAmount: number | null;
  deductionsDescription: string;
  netPay: number | null;
  taxRegime: string;
  bankAccountMasked: string;
  benefits: string[];
};

export type PayrollResponse = {
  employeeId: string;
  payroll: PayrollSnapshot;
  benefitCatalog: string[];
};
