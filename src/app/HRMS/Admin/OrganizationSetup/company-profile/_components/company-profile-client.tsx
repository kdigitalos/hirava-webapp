"use client";

// Company profile setup. Markup follows the approved prototype (new screens/organization.html):
// crumb + `ph` header, Basic Information card with the `logo-up` uploader and `form three`,
// then the Address and Regional cards side by side. Fields, API calls and toasts are unchanged.

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "@/lib/toast";

import { HvIcon } from "@/features/hv/HvIcon";

import css from "./company-profile.module.css";

type CompanyProfileDto = {
  id: string;
  logoUrl: string | null;
  companyName: string;
  industry: string;
  email: string;
  phone: string;
  website: string;
  taxId: string;
  description: string;
  streetAddress: string;
  city: string;
  state: string | null;
  zipCode: string | null;
  country: string | null;
  defaultCurrency: string;
  timezone: string | null;
  workStartTime: string | null;
  workEndTime: string | null;
  updatedAt: string;
};

function FormField({
  id,
  label,
  required,
  full,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  full?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={full ? "f full" : "f"}>
      <label htmlFor={id}>
        {label}
        {required ? <i> *</i> : null}
      </label>
      {children}
    </div>
  );
}

export function CompanyProfileClient() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [form, setForm] = useState<CompanyProfileDto | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/organization/company-profile", { credentials: "include", cache: "no-store" });
      if (!res.ok) throw new Error(await res.text().catch(() => `Failed (${res.status})`));
      const data = (await res.json()) as CompanyProfileDto;
      setForm(data);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not load company profile");
      setForm(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const patchField = <K extends keyof CompanyProfileDto>(key: K, value: CompanyProfileDto[K]) => {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const save = async () => {
    if (!form) return;
    setSaving(true);
    try {
      const body = {
        companyName: form.companyName,
        industry: form.industry,
        email: form.email,
        phone: form.phone,
        website: form.website,
        taxId: form.taxId,
        description: form.description,
        streetAddress: form.streetAddress,
        city: form.city,
        state: form.state,
        zipCode: form.zipCode,
        country: form.country,
        defaultCurrency: form.defaultCurrency,
        timezone: form.timezone,
        workStartTime: form.workStartTime,
        workEndTime: form.workEndTime,
      };
      const res = await fetch("/api/organization/company-profile", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof data?.error === "string" ? data.error : `Save failed (${res.status})`);
      }
      setForm(data as CompanyProfileDto);
      toast.success("Company profile updated successfully");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const onLogoSelected = async (file: File | null) => {
    if (!file) return;
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.set("logo", file);
      const res = await fetch("/api/organization/company-profile", {
        method: "POST",
        credentials: "include",
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof data?.error === "string" ? data.error : `Upload failed (${res.status})`);
      }
      setForm(data as CompanyProfileDto);
      toast.success("Company logo updated successfully");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Logo upload failed");
    } finally {
      setUploadingLogo(false);
    }
  };

  const clearLogo = async () => {
    setUploadingLogo(true);
    try {
      const res = await fetch("/api/organization/company-profile", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clearLogo: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof data?.error === "string" ? data.error : `Failed (${res.status})`);
      }
      setForm(data as CompanyProfileDto);
      toast.success("Company logo deleted successfully");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not remove logo");
    } finally {
      setUploadingLogo(false);
    }
  };

  const header = (
    <div className="ph">
      <div>
        <nav className="crumb" aria-label="Breadcrumb">
          <Link href="/Admin/OrganizationSetup/dashboard">Organization Setup</Link> / <b>Company Profile</b>
        </nav>
        <h1>Company Profile Setup</h1>
        <p>Configure your organization&apos;s basic information and settings</p>
      </div>
      {form ? (
        <div className="actions">
          <button type="button" className="btn primary" disabled={saving} onClick={() => void save()}>
            <HvIcon name="check" />
            {saving ? "Saving…" : "Save Changes"}
          </button>
        </div>
      ) : null}
    </div>
  );

  if (loading || !form) {
    return (
      <>
        {header}
        <div className="empty">
          <HvIcon name={loading ? "clock" : "alert"} />
          {loading ? "Loading company profile…" : "Could not load profile."}
        </div>
      </>
    );
  }

  return (
    <>
      {header}

      <section className="card">
        <div className="ch">
          <h3>Basic Information</h3>
          <p>Essential company details</p>
        </div>
        <div className={css.basic}>
          <div className={css.logoCol}>
            <label htmlFor="company-logo-upload" className="logo-up">
              {form.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.logoUrl} alt="Company logo" />
              ) : (
                <span className="sq">
                  <HvIcon name="upload" />
                </span>
              )}
              <b style={{ fontSize: 12 }}>Company Logo</b>
              <small>
                {uploadingLogo ? "Uploading…" : "Click to upload or drag and drop"} · PNG, JPG up to 5MB
              </small>
              <input
                id="company-logo-upload"
                type="file"
                accept="image/png,image/jpeg"
                disabled={uploadingLogo}
                className={css.hidden}
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  e.target.value = "";
                  void onLogoSelected(f);
                }}
              />
            </label>
            {form.logoUrl ? (
              <button type="button" className="btn sm no" disabled={uploadingLogo} onClick={() => void clearLogo()}>
                Remove logo
              </button>
            ) : null}
          </div>

          <div className="form three">
            <FormField id="cp-company-name" label="Company Name" required>
              <input id="cp-company-name" className="input" type="text" value={form.companyName} onChange={(e) => patchField("companyName", e.target.value)} />
            </FormField>
            <FormField id="cp-industry" label="Industry" required>
              <input id="cp-industry" className="input" type="text" value={form.industry} onChange={(e) => patchField("industry", e.target.value)} />
            </FormField>
            <FormField id="cp-email" label="Email Address" required>
              <input id="cp-email" className="input" type="email" value={form.email} onChange={(e) => patchField("email", e.target.value)} />
            </FormField>
            <FormField id="cp-phone" label="Phone Number" required>
              <input id="cp-phone" className="input" type="tel" value={form.phone} onChange={(e) => patchField("phone", e.target.value)} />
            </FormField>
            <FormField id="cp-website" label="Website" required>
              <input id="cp-website" className="input" type="url" value={form.website} onChange={(e) => patchField("website", e.target.value)} placeholder="https://example.com" />
            </FormField>
            <FormField id="cp-tax-id" label="Tax ID" required>
              <input id="cp-tax-id" className="input" type="text" value={form.taxId} onChange={(e) => patchField("taxId", e.target.value)} placeholder="xx-xxxxxx" />
            </FormField>
            <FormField id="cp-description" label="Company Description" required full>
              <textarea id="cp-description" value={form.description} onChange={(e) => patchField("description", e.target.value)} rows={3} style={{ minHeight: 70 }} />
            </FormField>
          </div>
        </div>
      </section>

      <div className="grid g12">
        <section className="card s6">
          <div className="ch">
            <h3>Address Information</h3>
            <p>Company registered address</p>
          </div>
          <div className="form">
            <FormField id="cp-street" label="Street Address" required full>
              <input id="cp-street" className="input" type="text" value={form.streetAddress} onChange={(e) => patchField("streetAddress", e.target.value)} />
            </FormField>
            <FormField id="cp-city" label="City" required>
              <input id="cp-city" className="input" type="text" value={form.city} onChange={(e) => patchField("city", e.target.value)} />
            </FormField>
            <FormField id="cp-state" label="State/Province">
              <input id="cp-state" className="input" type="text" value={form.state ?? ""} onChange={(e) => patchField("state", e.target.value.trim() ? e.target.value : null)} />
            </FormField>
            <FormField id="cp-zip" label="ZIP/Postal Code">
              <input id="cp-zip" className="input" type="text" value={form.zipCode ?? ""} onChange={(e) => patchField("zipCode", e.target.value.trim() ? e.target.value : null)} />
            </FormField>
            <FormField id="cp-country" label="Country">
              <input id="cp-country" className="input" type="text" value={form.country ?? ""} onChange={(e) => patchField("country", e.target.value.trim() ? e.target.value : null)} />
            </FormField>
          </div>
        </section>

        <section className="card s6">
          <div className="ch">
            <h3>Regional &amp; Working Hours Settings</h3>
            <p>Configure timezone, currency, and working hours</p>
          </div>
          <div className="form">
            <FormField id="cp-currency" label="Default Currency" required>
              <input id="cp-currency" className="input" type="text" value={form.defaultCurrency} onChange={(e) => patchField("defaultCurrency", e.target.value)} />
            </FormField>
            <FormField id="cp-timezone" label="Timezone">
              <input id="cp-timezone" className="input" type="text" value={form.timezone ?? ""} onChange={(e) => patchField("timezone", e.target.value.trim() ? e.target.value : null)} />
            </FormField>
            <FormField id="cp-work-start" label="Work Start Time">
              <input id="cp-work-start" className="input" type="time" value={(form.workStartTime ?? "").slice(0, 5)} onChange={(e) => patchField("workStartTime", e.target.value ? e.target.value : null)} />
            </FormField>
            <FormField id="cp-work-end" label="Work End Time">
              <input id="cp-work-end" className="input" type="time" value={(form.workEndTime ?? "").slice(0, 5)} onChange={(e) => patchField("workEndTime", e.target.value ? e.target.value : null)} />
            </FormField>
          </div>
        </section>
      </div>
    </>
  );
}
