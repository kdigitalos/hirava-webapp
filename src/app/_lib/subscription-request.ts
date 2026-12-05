/**
 * Shared contract for the public "Client Subscription & Onboarding" form.
 *
 * Both the client form (src/app/_components/SubscriptionForm.tsx) and the public
 * route handler (src/app/api/subscription-requests/route.ts) import from here, so
 * the inline hints a visitor sees and the rules the server enforces cannot drift.
 * The form is unauthenticated, so the server re-validates everything regardless of
 * what the browser allowed.
 */

export const PRODUCT_OPTIONS = [
  { value: "RMS", label: "RMS", hint: "Recruitment Management" },
  { value: "HRMS", label: "HRMS", hint: "Human Resource Management" },
  { value: "RMS_HRMS", label: "RMS + HRMS", hint: "Both products, one contract" },
] as const;

export const PLAN_OPTIONS = [
  { value: "QUARTERLY", label: "Quarterly", hint: "3-month subscription" },
  { value: "HALF_YEARLY", label: "Half-Yearly", hint: "6-month subscription" },
  { value: "ANNUAL", label: "Annual", hint: "12-month subscription" },
] as const;

export type ProductValue = (typeof PRODUCT_OPTIONS)[number]["value"];
export type PlanValue = (typeof PLAN_OPTIONS)[number]["value"];

/** Quarterly billing is only offered above this headcount (per the sales sheet). */
export const QUARTERLY_MIN_EMPLOYEES = 500;

export const QUARTERLY_HINT = `Available when employee count is more than ${QUARTERLY_MIN_EMPLOYEES}`;

export function includesRms(product: string): boolean {
  return product === "RMS" || product === "RMS_HRMS";
}

export function includesHrms(product: string): boolean {
  return product === "HRMS" || product === "RMS_HRMS";
}

/** True once headcount is known to exceed the quarterly threshold. */
export function quarterlyAllowed(numberOfEmployees: string | number | null | undefined): boolean {
  const n = typeof numberOfEmployees === "number" ? numberOfEmployees : Number(numberOfEmployees);
  return Number.isFinite(n) && n > QUARTERLY_MIN_EMPLOYEES;
}

/** Every field name the form posts. Keys double as the error-map keys. */
export type SubscriptionFormValues = {
  companyName: string;
  legalEntityName: string;
  industry: string;
  companyRegistrationNumber: string;
  gstNumber: string;
  panNumber: string;
  cinNumber: string;
  companyWebsite: string;
  yearOfEstablishment: string;
  numberOfEmployees: string;
  numberOfBranches: string;
  headquartersLocation: string;

  primaryContactName: string;
  primaryContactDesignation: string;
  primaryContactEmail: string;
  primaryContactMobile: string;

  alternateContactName: string;
  alternateContactDesignation: string;
  alternateContactEmail: string;
  alternateContactMobile: string;

  registeredAddress: string;
  registeredCity: string;
  registeredState: string;
  registeredCountry: string;
  registeredPinCode: string;

  corporateSameAsRegistered: boolean;
  corporateAddress: string;
  corporateCity: string;
  corporateState: string;
  corporateCountry: string;
  corporatePinCode: string;

  productRequired: string;
  subscriptionPlan: string;
  rmsUserCount: string;
  hrmsUserCount: string;
  expectedGoLiveDate: string;
};

export const EMPTY_FORM: SubscriptionFormValues = {
  companyName: "",
  legalEntityName: "",
  industry: "",
  companyRegistrationNumber: "",
  gstNumber: "",
  panNumber: "",
  cinNumber: "",
  companyWebsite: "",
  yearOfEstablishment: "",
  numberOfEmployees: "",
  numberOfBranches: "",
  headquartersLocation: "",

  primaryContactName: "",
  primaryContactDesignation: "",
  primaryContactEmail: "",
  primaryContactMobile: "",

  alternateContactName: "",
  alternateContactDesignation: "",
  alternateContactEmail: "",
  alternateContactMobile: "",

  registeredAddress: "",
  registeredCity: "",
  registeredState: "",
  registeredCountry: "India",
  registeredPinCode: "",

  corporateSameAsRegistered: true,
  corporateAddress: "",
  corporateCity: "",
  corporateState: "",
  corporateCountry: "India",
  corporatePinCode: "",

  productRequired: "",
  subscriptionPlan: "",
  rmsUserCount: "",
  hrmsUserCount: "",
  expectedGoLiveDate: "",
};

export type FieldErrors = Partial<Record<keyof SubscriptionFormValues, string>>;

/** Which step each field belongs to, so a failed submit can jump to the first bad step. */
export const STEP_FIELDS: (keyof SubscriptionFormValues)[][] = [
  [
    "companyName",
    "legalEntityName",
    "industry",
    "companyRegistrationNumber",
    "gstNumber",
    "panNumber",
    "cinNumber",
    "companyWebsite",
    "yearOfEstablishment",
    "numberOfEmployees",
    "numberOfBranches",
    "headquartersLocation",
  ],
  [
    "primaryContactName",
    "primaryContactDesignation",
    "primaryContactEmail",
    "primaryContactMobile",
    "alternateContactName",
    "alternateContactDesignation",
    "alternateContactEmail",
    "alternateContactMobile",
  ],
  [
    "registeredAddress",
    "registeredCity",
    "registeredState",
    "registeredCountry",
    "registeredPinCode",
    "corporateSameAsRegistered",
    "corporateAddress",
    "corporateCity",
    "corporateState",
    "corporateCountry",
    "corporatePinCode",
  ],
  ["productRequired", "subscriptionPlan", "rmsUserCount", "hrmsUserCount", "expectedGoLiveDate"],
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[+()\d][\d\s()+-]{6,19}$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

/** Parses an optional whole number. `invalid` distinguishes "not a number" from "absent". */
function optionalInt(raw: string): { ok: true; value: number | null } | { ok: false } {
  if (raw === "") return { ok: true, value: null };
  if (!/^\d+$/.test(raw)) return { ok: false };
  const n = Number(raw);
  return Number.isSafeInteger(n) ? { ok: true, value: n } : { ok: false };
}

/** Today as YYYY-MM-DD in local time — ISO strings compare correctly as strings. */
export function todayIso(): string {
  const now = new Date();
  const m = `${now.getMonth() + 1}`.padStart(2, "0");
  const d = `${now.getDate()}`.padStart(2, "0");
  return `${now.getFullYear()}-${m}-${d}`;
}

export type ParsedSubscriptionRequest = {
  companyName: string;
  legalEntityName: string | null;
  industry: string | null;
  companyRegistrationNumber: string | null;
  gstNumber: string | null;
  panNumber: string | null;
  cinNumber: string | null;
  companyWebsite: string | null;
  yearOfEstablishment: number | null;
  numberOfEmployees: number | null;
  numberOfBranches: number | null;
  headquartersLocation: string | null;

  primaryContactName: string;
  primaryContactDesignation: string | null;
  primaryContactEmail: string;
  primaryContactMobile: string;

  alternateContactName: string | null;
  alternateContactDesignation: string | null;
  alternateContactEmail: string | null;
  alternateContactMobile: string | null;

  registeredAddress: string | null;
  registeredCity: string | null;
  registeredState: string | null;
  registeredCountry: string | null;
  registeredPinCode: string | null;

  corporateSameAsRegistered: boolean;
  corporateAddress: string | null;
  corporateCity: string | null;
  corporateState: string | null;
  corporateCountry: string | null;
  corporatePinCode: string | null;

  productRequired: ProductValue;
  subscriptionPlan: PlanValue;
  rmsUserCount: number | null;
  hrmsUserCount: number | null;
  expectedGoLiveDate: string | null;
};

export type ValidationResult =
  | { ok: true; data: ParsedSubscriptionRequest }
  | { ok: false; errors: FieldErrors };

/**
 * Validates and normalises a raw submission. Runs unchanged on the client (for
 * inline errors) and on the server (as the real gate).
 */
export function validateSubscriptionRequest(raw: Record<string, unknown>): ValidationResult {
  const errors: FieldErrors = {};

  const companyName = str(raw.companyName);
  if (!companyName) errors.companyName = "Company name is required";
  else if (companyName.length > 255) errors.companyName = "Company name is too long";

  const primaryContactName = str(raw.primaryContactName);
  if (!primaryContactName) errors.primaryContactName = "Contact name is required";

  const primaryContactEmail = str(raw.primaryContactEmail);
  if (!primaryContactEmail) errors.primaryContactEmail = "Email address is required";
  else if (!EMAIL_RE.test(primaryContactEmail)) errors.primaryContactEmail = "Enter a valid email address";

  const primaryContactMobile = str(raw.primaryContactMobile);
  if (!primaryContactMobile) errors.primaryContactMobile = "Mobile number is required";
  else if (!PHONE_RE.test(primaryContactMobile)) errors.primaryContactMobile = "Enter a valid mobile number";

  const alternateContactEmail = str(raw.alternateContactEmail);
  if (alternateContactEmail && !EMAIL_RE.test(alternateContactEmail)) {
    errors.alternateContactEmail = "Enter a valid email address";
  }
  const alternateContactMobile = str(raw.alternateContactMobile);
  if (alternateContactMobile && !PHONE_RE.test(alternateContactMobile)) {
    errors.alternateContactMobile = "Enter a valid mobile number";
  }

  const companyWebsite = str(raw.companyWebsite);
  if (companyWebsite && !/^([a-z][a-z0-9+.-]*:\/\/)?[^\s.]+\.[^\s]{2,}$/i.test(companyWebsite)) {
    errors.companyWebsite = "Enter a valid website URL";
  }

  const yearRaw = str(raw.yearOfEstablishment);
  const yearParsed = optionalInt(yearRaw);
  let yearOfEstablishment: number | null = null;
  if (!yearParsed.ok) {
    errors.yearOfEstablishment = "Enter a valid year";
  } else {
    yearOfEstablishment = yearParsed.value;
    const currentYear = new Date().getFullYear();
    if (yearOfEstablishment !== null && (yearOfEstablishment < 1800 || yearOfEstablishment > currentYear)) {
      errors.yearOfEstablishment = `Enter a year between 1800 and ${currentYear}`;
    }
  }

  const employeesParsed = optionalInt(str(raw.numberOfEmployees));
  let numberOfEmployees: number | null = null;
  if (!employeesParsed.ok) errors.numberOfEmployees = "Enter a whole number";
  else numberOfEmployees = employeesParsed.value;

  const branchesParsed = optionalInt(str(raw.numberOfBranches));
  let numberOfBranches: number | null = null;
  if (!branchesParsed.ok) errors.numberOfBranches = "Enter a whole number";
  else numberOfBranches = branchesParsed.value;

  const productRequired = str(raw.productRequired);
  if (!productRequired) errors.productRequired = "Select the product you need";
  else if (!PRODUCT_OPTIONS.some((o) => o.value === productRequired)) {
    errors.productRequired = "Select a valid product";
  }

  const subscriptionPlan = str(raw.subscriptionPlan);
  if (!subscriptionPlan) errors.subscriptionPlan = "Select a subscription plan";
  else if (!PLAN_OPTIONS.some((o) => o.value === subscriptionPlan)) {
    errors.subscriptionPlan = "Select a valid plan";
  } else if (subscriptionPlan === "QUARTERLY" && !quarterlyAllowed(numberOfEmployees)) {
    errors.subscriptionPlan = QUARTERLY_HINT;
  }

  // Seat counts are only required for products actually selected.
  const rmsParsed = optionalInt(str(raw.rmsUserCount));
  let rmsUserCount: number | null = null;
  if (!rmsParsed.ok) {
    errors.rmsUserCount = "Enter a whole number";
  } else {
    rmsUserCount = rmsParsed.value;
    if (includesRms(productRequired)) {
      if (rmsUserCount === null) errors.rmsUserCount = "Enter the number of RMS users";
      else if (rmsUserCount < 1) errors.rmsUserCount = "At least 1 user is required";
    } else {
      rmsUserCount = null;
    }
  }

  const hrmsParsed = optionalInt(str(raw.hrmsUserCount));
  let hrmsUserCount: number | null = null;
  if (!hrmsParsed.ok) {
    errors.hrmsUserCount = "Enter a whole number";
  } else {
    hrmsUserCount = hrmsParsed.value;
    if (includesHrms(productRequired)) {
      if (hrmsUserCount === null) errors.hrmsUserCount = "Enter the number of HRMS users";
      else if (hrmsUserCount < 1) errors.hrmsUserCount = "At least 1 user is required";
    } else {
      hrmsUserCount = null;
    }
  }

  const expectedGoLiveDateRaw = str(raw.expectedGoLiveDate);
  let expectedGoLiveDate: string | null = null;
  if (expectedGoLiveDateRaw) {
    if (!ISO_DATE_RE.test(expectedGoLiveDateRaw) || Number.isNaN(Date.parse(expectedGoLiveDateRaw))) {
      errors.expectedGoLiveDate = "Enter a valid date";
    } else if (expectedGoLiveDateRaw < todayIso()) {
      errors.expectedGoLiveDate = "Go-live date cannot be in the past";
    } else {
      expectedGoLiveDate = expectedGoLiveDateRaw;
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const sameAsRegistered = raw.corporateSameAsRegistered === true || raw.corporateSameAsRegistered === "true";
  const nullable = (v: unknown) => str(v) || null;

  return {
    ok: true,
    data: {
      companyName,
      legalEntityName: nullable(raw.legalEntityName),
      industry: nullable(raw.industry),
      companyRegistrationNumber: nullable(raw.companyRegistrationNumber),
      gstNumber: nullable(raw.gstNumber),
      panNumber: nullable(raw.panNumber),
      cinNumber: nullable(raw.cinNumber),
      companyWebsite: companyWebsite || null,
      yearOfEstablishment,
      numberOfEmployees,
      numberOfBranches,
      headquartersLocation: nullable(raw.headquartersLocation),

      primaryContactName,
      primaryContactDesignation: nullable(raw.primaryContactDesignation),
      primaryContactEmail: primaryContactEmail.toLowerCase(),
      primaryContactMobile,

      alternateContactName: nullable(raw.alternateContactName),
      alternateContactDesignation: nullable(raw.alternateContactDesignation),
      alternateContactEmail: alternateContactEmail ? alternateContactEmail.toLowerCase() : null,
      alternateContactMobile: alternateContactMobile || null,

      registeredAddress: nullable(raw.registeredAddress),
      registeredCity: nullable(raw.registeredCity),
      registeredState: nullable(raw.registeredState),
      registeredCountry: nullable(raw.registeredCountry),
      registeredPinCode: nullable(raw.registeredPinCode),

      // When the corporate office matches, we store the flag rather than duplicating the address.
      corporateSameAsRegistered: sameAsRegistered,
      corporateAddress: sameAsRegistered ? null : nullable(raw.corporateAddress),
      corporateCity: sameAsRegistered ? null : nullable(raw.corporateCity),
      corporateState: sameAsRegistered ? null : nullable(raw.corporateState),
      corporateCountry: sameAsRegistered ? null : nullable(raw.corporateCountry),
      corporatePinCode: sameAsRegistered ? null : nullable(raw.corporatePinCode),

      productRequired: productRequired as ProductValue,
      subscriptionPlan: subscriptionPlan as PlanValue,
      rmsUserCount,
      hrmsUserCount,
      expectedGoLiveDate,
    },
  };
}
