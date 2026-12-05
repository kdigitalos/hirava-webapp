"use client";

import { useMemo, useState } from "react";

import {
  EMPTY_FORM,
  PLAN_OPTIONS,
  PRODUCT_OPTIONS,
  QUARTERLY_HINT,
  STEP_FIELDS,
  includesHrms,
  includesRms,
  quarterlyAllowed,
  todayIso,
  validateSubscriptionRequest,
  type FieldErrors,
  type SubscriptionFormValues,
} from "../_lib/subscription-request";

const STEPS = [
  { title: "Company", caption: "Who you are" },
  { title: "Contacts", caption: "Who we speak to" },
  { title: "Address", caption: "Where you operate" },
  { title: "Subscription", caption: "What you need" },
] as const;

/* --------------------------------- fields --------------------------------- */

const inputBase =
  "w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:ring-4 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400";
const inputOk = "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100";
const inputBad = "border-rose-400 focus:border-rose-500 focus:ring-rose-100";

function Field({
  label,
  htmlFor,
  required,
  error,
  hint,
  className = "",
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  error?: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="ml-0.5 text-rose-500">*</span>}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

/* ------------------------------- the wizard ------------------------------- */

type Status = "editing" | "submitting" | "done";

export default function SubscriptionForm() {
  const [values, setValues] = useState<SubscriptionFormValues>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState<Status>("editing");
  const [formError, setFormError] = useState<string | null>(null);

  const minDate = useMemo(() => todayIso(), []);
  const allowQuarterly = quarterlyAllowed(values.numberOfEmployees);
  const needsRmsSeats = includesRms(values.productRequired);
  const needsHrmsSeats = includesHrms(values.productRequired);

  function set<K extends keyof SubscriptionFormValues>(key: K, value: SubscriptionFormValues[K]) {
    setValues((prev) => {
      const next = { ...prev, [key]: value };
      // Headcount drives quarterly eligibility, so drop a now-invalid plan choice.
      if (key === "numberOfEmployees" && next.subscriptionPlan === "QUARTERLY" && !quarterlyAllowed(value as string)) {
        next.subscriptionPlan = "";
      }
      return next;
    });
    setErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setFormError(null);
  }

  /** Validates everything, then keeps only the errors belonging to `stepIndex`. */
  function errorsForStep(stepIndex: number): FieldErrors {
    const result = validateSubscriptionRequest(values as unknown as Record<string, unknown>);
    if (result.ok) return {};
    const scoped: FieldErrors = {};
    for (const field of STEP_FIELDS[stepIndex]) {
      if (result.errors[field]) scoped[field] = result.errors[field];
    }
    return scoped;
  }

  function goNext() {
    const scoped = errorsForStep(step);
    if (Object.keys(scoped).length > 0) {
      setErrors(scoped);
      return;
    }
    setErrors({});
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
    scrollToTop();
  }

  function goBack() {
    setErrors({});
    setStep((s) => Math.max(s - 1, 0));
    scrollToTop();
  }

  function scrollToTop() {
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /** Sends the user to the earliest step that still has an error. */
  function jumpToFirstError(fieldErrors: FieldErrors) {
    const bad = STEP_FIELDS.findIndex((fields) => fields.some((f) => fieldErrors[f]));
    if (bad >= 0) setStep(bad);
    scrollToTop();
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (status === "submitting") return;

    const result = validateSubscriptionRequest(values as unknown as Record<string, unknown>);
    if (!result.ok) {
      setErrors(result.errors);
      setFormError("Please correct the highlighted fields.");
      jumpToFirstError(result.errors);
      return;
    }

    setStatus("submitting");
    setFormError(null);
    try {
      const res = await fetch("/api/subscription-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const body = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (body?.fieldErrors) {
          setErrors(body.fieldErrors as FieldErrors);
          jumpToFirstError(body.fieldErrors as FieldErrors);
        }
        setFormError(body?.error ?? "Something went wrong. Please try again.");
        setStatus("editing");
        return;
      }

      setStatus("done");
      scrollToTop();
    } catch {
      setFormError("We could not reach the server. Check your connection and try again.");
      setStatus("editing");
    }
  }

  if (status === "done") {
    return <SuccessCard email={values.primaryContactEmail} />;
  }

  const submitting = status === "submitting";

  return (
    <form data-ui="surface"
      onSubmit={handleSubmit}
      noValidate
      className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60"
    >
      <StepHeader step={step} />

      <div className="px-6 py-8 sm:px-10">
        {step === 0 && <CompanyStep values={values} errors={errors} set={set} />}
        {step === 1 && <ContactStep values={values} errors={errors} set={set} />}
        {step === 2 && <AddressStep values={values} errors={errors} set={set} />}
        {step === 3 && (
          <SubscriptionStep
            values={values}
            errors={errors}
            set={set}
            allowQuarterly={allowQuarterly}
            needsRmsSeats={needsRmsSeats}
            needsHrmsSeats={needsHrmsSeats}
            minDate={minDate}
          />
        )}

        {formError && (
          <p className="mt-8 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {formError}
          </p>
        )}
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-slate-50 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-10">
        <button data-ui="button"
          type="button"
          onClick={goBack}
          disabled={step === 0 || submitting}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:text-slate-900 disabled:pointer-events-none disabled:opacity-0"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden>
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          Back
        </button>

        <div className="flex items-center gap-3">
          <span className="hidden text-xs font-medium text-slate-500 sm:inline">
            Step {step + 1} of {STEPS.length}
          </span>
          {step < STEPS.length - 1 ? (
            <button data-ui="button" data-variant="primary"
              type="button"
              onClick={goNext}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200"
            >
              Continue
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden>
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </button>
          ) : (
            <button data-ui="button" data-variant="primary"
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting && (
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden>
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="4" />
                  <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              )}
              {submitting ? "Submitting…" : "Submit request"}
            </button>
          )}
        </div>
      </div>
    </form>
  );
}

/* -------------------------------- sections -------------------------------- */

function StepHeader({ step }: { step: number }) {
  const pct = ((step + 1) / STEPS.length) * 100;
  return (
    <div className="border-b border-slate-200 bg-white px-6 pt-7 sm:px-10">
      <ol className="flex flex-wrap items-center gap-x-6 gap-y-3">
        {STEPS.map((s, i) => {
          const state = i < step ? "done" : i === step ? "current" : "todo";
          return (
            <li key={s.title} className="flex items-center gap-2.5">
              <span
                className={[
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition",
                  state === "done"
                    ? "bg-indigo-600 text-white"
                    : state === "current"
                      ? "bg-indigo-100 text-indigo-700 ring-2 ring-indigo-500"
                      : "bg-slate-100 text-slate-400",
                ].join(" ")}
              >
                {state === "done" ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden>
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                ) : (
                  i + 1
                )}
              </span>
              <span className="hidden sm:block">
                <span
                  className={`block text-sm font-semibold ${state === "todo" ? "text-slate-400" : "text-slate-900"}`}
                >
                  {s.title}
                </span>
                <span className="block text-xs text-slate-400">{s.caption}</span>
              </span>
            </li>
          );
        })}
      </ol>
      <div className="mt-6 h-1 w-full overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-indigo-600 transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function SectionTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-7">
      <h2 data-ui="section-title" className="text-xl font-semibold tracking-tight text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
    </div>
  );
}

function GroupLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-4 mt-2 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
      {children}
      <span className="h-px flex-1 bg-slate-200" />
    </p>
  );
}

type StepProps = {
  values: SubscriptionFormValues;
  errors: FieldErrors;
  set: <K extends keyof SubscriptionFormValues>(key: K, value: SubscriptionFormValues[K]) => void;
};

function CompanyStep({ values, errors, set }: StepProps) {
  const text = (key: keyof SubscriptionFormValues, label: string, opts: { required?: boolean; placeholder?: string; hint?: string; type?: string; span?: boolean } = {}) => (
    <Field
      label={label}
      htmlFor={key}
      required={opts.required}
      error={errors[key]}
      hint={opts.hint}
      className={opts.span ? "sm:col-span-2" : undefined}
    >
      <input data-ui="field"
        id={key}
        name={key}
        type={opts.type ?? "text"}
        inputMode={opts.type === "number" ? "numeric" : undefined}
        value={values[key] as string}
        placeholder={opts.placeholder}
        onChange={(e) => set(key, e.target.value as SubscriptionFormValues[typeof key])}
        className={`${inputBase} ${errors[key] ? inputBad : inputOk}`}
      />
    </Field>
  );

  return (
    <>
      <SectionTitle title="Company information" subtitle="Tell us about the organisation subscribing to Hirava." />
      <div className="grid gap-5 sm:grid-cols-2">
        {text("companyName", "Company Name", { required: true, placeholder: "Acme Technologies", span: true })}
        {text("legalEntityName", "Legal Entity Name", { placeholder: "Acme Technologies Pvt. Ltd." })}
        {text("industry", "Industry", { placeholder: "Information Technology" })}
        {text("companyRegistrationNumber", "Company Registration Number", { placeholder: "U72900KA2015PTC000000" })}
        {text("gstNumber", "GST Number", { placeholder: "29ABCDE1234F1Z5" })}
        {text("panNumber", "PAN Number", { placeholder: "ABCDE1234F" })}
        {text("cinNumber", "CIN Number", { placeholder: "If applicable" })}
        {text("companyWebsite", "Company Website", { placeholder: "www.acme.com" })}
        {text("yearOfEstablishment", "Year of Establishment", { placeholder: "2015", type: "number" })}
        {text("numberOfEmployees", "Number of Employees", { placeholder: "250", type: "number", hint: "Determines which billing cycles you can choose" })}
        {text("numberOfBranches", "Number of Branches", { placeholder: "3", type: "number" })}
        {text("headquartersLocation", "Headquarters Location", { placeholder: "Bengaluru, India", span: true })}
      </div>
    </>
  );
}

function ContactStep({ values, errors, set }: StepProps) {
  const text = (key: keyof SubscriptionFormValues, label: string, opts: { required?: boolean; placeholder?: string; type?: string } = {}) => (
    <Field label={label} htmlFor={key} required={opts.required} error={errors[key]}>
      <input data-ui="field"
        id={key}
        name={key}
        type={opts.type ?? "text"}
        value={values[key] as string}
        placeholder={opts.placeholder}
        onChange={(e) => set(key, e.target.value as SubscriptionFormValues[typeof key])}
        className={`${inputBase} ${errors[key] ? inputBad : inputOk}`}
      />
    </Field>
  );

  return (
    <>
      <SectionTitle title="Primary contact details" subtitle="The people our onboarding team will reach out to." />

      <GroupLabel>Primary contact person</GroupLabel>
      <div className="grid gap-5 sm:grid-cols-2">
        {text("primaryContactName", "Full Name", { required: true, placeholder: "Priya Sharma" })}
        {text("primaryContactDesignation", "Designation", { placeholder: "Head of HR" })}
        {text("primaryContactEmail", "Email Address", { required: true, placeholder: "priya@acme.com", type: "email" })}
        {text("primaryContactMobile", "Mobile Number", { required: true, placeholder: "+91 98765 43210", type: "tel" })}
      </div>

      <GroupLabel>Alternate contact person (optional)</GroupLabel>
      <div className="grid gap-5 sm:grid-cols-2">
        {text("alternateContactName", "Full Name", { placeholder: "Rahul Verma" })}
        {text("alternateContactDesignation", "Designation", { placeholder: "IT Manager" })}
        {text("alternateContactEmail", "Email Address", { placeholder: "rahul@acme.com", type: "email" })}
        {text("alternateContactMobile", "Mobile Number", { placeholder: "+91 90000 00000", type: "tel" })}
      </div>
    </>
  );
}

function AddressStep({ values, errors, set }: StepProps) {
  const same = values.corporateSameAsRegistered;

  const text = (key: keyof SubscriptionFormValues, label: string, opts: { placeholder?: string; disabled?: boolean } = {}) => (
    <Field label={label} htmlFor={key} error={errors[key]}>
      <input data-ui="field"
        id={key}
        name={key}
        type="text"
        value={values[key] as string}
        placeholder={opts.placeholder}
        disabled={opts.disabled}
        onChange={(e) => set(key, e.target.value as SubscriptionFormValues[typeof key])}
        className={`${inputBase} ${errors[key] ? inputBad : inputOk}`}
      />
    </Field>
  );

  const area = (key: keyof SubscriptionFormValues, label: string, disabled?: boolean) => (
    <Field label={label} htmlFor={key} error={errors[key]} className="sm:col-span-2">
      <textarea data-ui="field"
        id={key}
        name={key}
        rows={3}
        value={values[key] as string}
        disabled={disabled}
        placeholder="Street, building, landmark"
        onChange={(e) => set(key, e.target.value as SubscriptionFormValues[typeof key])}
        className={`${inputBase} resize-y ${errors[key] ? inputBad : inputOk}`}
      />
    </Field>
  );

  return (
    <>
      <SectionTitle title="Company address" subtitle="Used on invoices and the subscription agreement." />

      <GroupLabel>Registered office</GroupLabel>
      <div className="grid gap-5 sm:grid-cols-2">
        {area("registeredAddress", "Address")}
        {text("registeredCity", "City", { placeholder: "Bengaluru" })}
        {text("registeredState", "State", { placeholder: "Karnataka" })}
        {text("registeredCountry", "Country", { placeholder: "India" })}
        {text("registeredPinCode", "PIN Code", { placeholder: "560001" })}
      </div>

      <GroupLabel>Corporate office</GroupLabel>
      <label className="mb-5 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:border-indigo-300">
        <input data-ui="field"
          type="checkbox"
          checked={same}
          onChange={(e) => set("corporateSameAsRegistered", e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
        />
        <span>
          <span className="block text-sm font-medium text-slate-800">Same as registered office</span>
          <span className="block text-xs text-slate-500">Uncheck if your corporate office is at a different address.</span>
        </span>
      </label>

      {!same && (
        <div className="grid gap-5 sm:grid-cols-2">
          {area("corporateAddress", "Address")}
          {text("corporateCity", "City", { placeholder: "Mumbai" })}
          {text("corporateState", "State", { placeholder: "Maharashtra" })}
          {text("corporateCountry", "Country", { placeholder: "India" })}
          {text("corporatePinCode", "PIN Code", { placeholder: "400001" })}
        </div>
      )}
    </>
  );
}

function SubscriptionStep({
  values,
  errors,
  set,
  allowQuarterly,
  needsRmsSeats,
  needsHrmsSeats,
  minDate,
}: StepProps & {
  allowQuarterly: boolean;
  needsRmsSeats: boolean;
  needsHrmsSeats: boolean;
  minDate: string;
}) {
  return (
    <>
      <SectionTitle title="Subscription details" subtitle="Choose your products, billing cycle and target go-live." />

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-slate-700">
          Product Required<span className="ml-0.5 text-rose-500">*</span>
        </legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {PRODUCT_OPTIONS.map((opt) => {
            const active = values.productRequired === opt.value;
            return (
              <label
                key={opt.value}
                className={[
                  "flex cursor-pointer flex-col rounded-2xl border-2 p-4 transition",
                  active
                    ? "border-indigo-600 bg-indigo-50/60 shadow-sm"
                    : "border-slate-200 bg-white hover:border-indigo-300",
                ].join(" ")}
              >
                <span className="flex items-center gap-2.5">
                  <input data-ui="field"
                    type="radio"
                    name="productRequired"
                    value={opt.value}
                    checked={active}
                    onChange={() => set("productRequired", opt.value)}
                    className="h-4 w-4 border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-sm font-semibold text-slate-900">{opt.label}</span>
                </span>
                <span className="mt-1.5 pl-7 text-xs text-slate-500">{opt.hint}</span>
              </label>
            );
          })}
        </div>
        {errors.productRequired && (
          <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.productRequired}</p>
        )}
      </fieldset>

      <fieldset className="mt-8">
        <legend className="mb-1.5 text-sm font-medium text-slate-700">
          Subscription Plan<span className="ml-0.5 text-rose-500">*</span>
        </legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {PLAN_OPTIONS.map((opt) => {
            const locked = opt.value === "QUARTERLY" && !allowQuarterly;
            const active = values.subscriptionPlan === opt.value;
            return (
              <label
                key={opt.value}
                className={[
                  "flex cursor-pointer flex-col rounded-2xl border-2 p-4 transition",
                  locked
                    ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-70"
                    : active
                      ? "border-indigo-600 bg-indigo-50/60 shadow-sm"
                      : "border-slate-200 bg-white hover:border-indigo-300",
                ].join(" ")}
              >
                <span className="flex items-center gap-2.5">
                  <input data-ui="field"
                    type="radio"
                    name="subscriptionPlan"
                    value={opt.value}
                    checked={active}
                    disabled={locked}
                    onChange={() => set("subscriptionPlan", opt.value)}
                    className="h-4 w-4 border-slate-300 text-indigo-600 focus:ring-indigo-500 disabled:opacity-50"
                  />
                  <span className={`text-sm font-semibold ${locked ? "text-slate-400" : "text-slate-900"}`}>
                    {opt.label}
                  </span>
                </span>
                <span className="mt-1.5 pl-7 text-xs text-slate-500">
                  {locked ? QUARTERLY_HINT : opt.hint}
                </span>
              </label>
            );
          })}
        </div>
        {errors.subscriptionPlan && (
          <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.subscriptionPlan}</p>
        )}
      </fieldset>

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <Field
          label="Number of Users for RMS"
          htmlFor="rmsUserCount"
          required={needsRmsSeats}
          error={errors.rmsUserCount}
          hint={needsRmsSeats ? undefined : "Select a plan that includes RMS to set this"}
        >
          <input data-ui="field"
            id="rmsUserCount"
            name="rmsUserCount"
            type="number"
            min={1}
            inputMode="numeric"
            disabled={!needsRmsSeats}
            value={values.rmsUserCount}
            placeholder="e.g. 25"
            onChange={(e) => set("rmsUserCount", e.target.value)}
            className={`${inputBase} ${errors.rmsUserCount ? inputBad : inputOk}`}
          />
        </Field>

        <Field
          label="Number of Users for HRMS"
          htmlFor="hrmsUserCount"
          required={needsHrmsSeats}
          error={errors.hrmsUserCount}
          hint={needsHrmsSeats ? undefined : "Select a plan that includes HRMS to set this"}
        >
          <input data-ui="field"
            id="hrmsUserCount"
            name="hrmsUserCount"
            type="number"
            min={1}
            inputMode="numeric"
            disabled={!needsHrmsSeats}
            value={values.hrmsUserCount}
            placeholder="e.g. 250"
            onChange={(e) => set("hrmsUserCount", e.target.value)}
            className={`${inputBase} ${errors.hrmsUserCount ? inputBad : inputOk}`}
          />
        </Field>

        <Field
          label="Expected Go-Live Date"
          htmlFor="expectedGoLiveDate"
          error={errors.expectedGoLiveDate}
          hint="When you would like to start using Hirava"
        >
          <input data-ui="field"
            id="expectedGoLiveDate"
            name="expectedGoLiveDate"
            type="date"
            min={minDate}
            value={values.expectedGoLiveDate}
            onChange={(e) => set("expectedGoLiveDate", e.target.value)}
            className={`${inputBase} ${errors.expectedGoLiveDate ? inputBad : inputOk}`}
          />
        </Field>
      </div>

      <p className="mt-8 text-xs leading-5 text-slate-500">
        By submitting this form you agree to be contacted by the Hirava team about your
        subscription. We never share your details with third parties.
      </p>
    </>
  );
}

/* -------------------------------- success -------------------------------- */

function SuccessCard({ email }: { email: string }) {
  return (
    // `self-start` stops the grid stretching this short card to the left rail's height.
    <div data-ui="surface" className="self-start rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-xl shadow-slate-200/60 sm:p-14">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 ring-8 ring-emerald-50/60">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="h-8 w-8 text-emerald-600" aria-hidden>
          <path d="M20 6 9 17l-5-5" />
        </svg>
      </span>

      <h2 data-ui="section-title" className="mt-7 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
        Thank you — we have your request
      </h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600">
        Our onboarding team will review your details and get in touch at{" "}
        <span className="font-medium text-slate-900">{email}</span>. Your registration request is saved; account access is not yet activated.
      </p>

    </div>
  );
}
