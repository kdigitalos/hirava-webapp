export type FieldErrors = Record<string, string>;

export const currencyHelp = "Select a currency, such as INR, USD or EUR.";
export const salaryHelp = "Maximum salary must be at least minimum salary.";

export function validateJobAmounts(details: Record<string, unknown>): FieldErrors {
  const errors: FieldErrors = {};
  const currency = String(details.currency ?? "").trim().toUpperCase();
  const hasAmount = ["budget", "salary_min", "salary_max"].some(key => details[key] != null && details[key] !== "");
  if (currency && !/^[A-Z]{3}$/.test(currency)) errors.currency = currencyHelp;
  else if (hasAmount && !currency) errors.currency = "Enter a currency code, such as INR, when you enter a budget or salary.";
  if (details.salary_min != null && details.salary_min !== "" && details.salary_max != null && details.salary_max !== ""
    && Number(details.salary_max) < Number(details.salary_min)) errors.salary_max = salaryHelp;
  return errors;
}

type Issue = { loc?: (string | number)[]; type?: string; msg?: string; ctx?: Record<string, unknown> };

export class JobRequestError extends Error {
  constructor(message: string, public fields: FieldErrors = {}) { super(message); }
}

export function jobRequestError(detail: unknown, labels: Record<string, string>): JobRequestError {
  if (typeof detail === "string") return new JobRequestError(detail);
  if (!Array.isArray(detail)) return new JobRequestError("We couldn't complete the request. Please try again.");
  const fields: FieldErrors = {};
  const messages = (detail as Issue[]).map(issue => {
    let key = String(issue.loc?.filter(part => typeof part === "string").at(-1) ?? "");
    let message = "Check this value and try again.";
    if (issue.msg?.includes("Maximum salary cannot")) { key = "salary_max"; message = salaryHelp; }
    else if (issue.msg?.includes("Currency is required")) { key = "currency"; message = "Enter a currency code, such as INR, when you enter a budget or salary."; }
    else if (key === "currency") message = currencyHelp;
    else if (issue.type === "missing") message = "This field is required.";
    else if (issue.type === "string_too_long") message = `Use ${issue.ctx?.max_length} characters or fewer.`;
    else if (issue.type === "string_too_short") message = `Enter at least ${issue.ctx?.min_length} characters.`;
    else if (issue.type === "greater_than_equal") message = `Enter ${issue.ctx?.ge} or more.`;
    else if (issue.type === "less_than_equal") message = `Enter ${issue.ctx?.le} or less.`;
    else if (issue.type?.startsWith("decimal") || issue.type?.startsWith("float")) message = "Enter a valid amount with no more than two decimal places.";
    else if (issue.type?.startsWith("int")) message = "Enter a whole number.";
    else if (issue.type?.startsWith("date")) message = "Enter a valid date.";
    else if (issue.msg?.includes("Job link must")) { key = "job_link"; message = "Enter a web address starting with https:// or http://."; }
    else if (issue.msg?.includes("Custom job fields exceed")) { key = "extra_fields"; message = "There are too many custom field details. Remove some fields or shorten their text."; }
    const label = labels[key];
    if (label) fields[key] = message;
    return label ? `${label}: ${message}` : "Some job details are invalid. Review the form and try again.";
  });
  return new JobRequestError([...new Set(messages)].join(" "), fields);
}
