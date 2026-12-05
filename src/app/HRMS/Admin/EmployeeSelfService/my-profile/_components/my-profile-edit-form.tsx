"use client";

import type { FormEvent } from "react";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "@/lib/toast";

import { kit } from "@/features/hr-operations/hv-kit";
import { HvIcon } from "@/features/hv/HvIcon";
import { joinEssPath, essBaseFromPathname } from "@/lib/ess-base";

import styles from "./profile.module.css";
import { initialsOf } from "@/lib/initials";

/** Mirrors GET /api/my-profile JSON (no server imports in client bundle). */
type ProfileApi = {
  displayName?: string | null;
  gender?: string | null;
  country?: string | null;
  state?: string | null;
  preferredLanguage?: string | null;
  timeZone?: string | null;
  personalEmail?: string | null;
  personalPhone?: string | null;
  homeAddress?: string | null;
  permanentAddress?: string | null;
  emergencyName?: string | null;
  emergencyRelationship?: string | null;
  emergencyPhone?: string | null;
};

type EmployeeApi = {
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
};

type MyProfileApiResponse = {
  employee: EmployeeApi | null;
  profile: ProfileApi;
};

// Markup follows the prototype language (new screens/self-service.html). Also mounted by
// /Employee/my-profile/edit, whose layout is not `.hv`, so every state renders its own `.hv` root.
function FormField({
  id,
  label,
  defaultValue,
}: {
  id: string;
  label: string;
  defaultValue: string;
}) {
  return (
    <div className="f">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={id}
        defaultValue={defaultValue}
        autoComplete="off"
        className="input"
      />
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="sect" style={{ margin: "24px 0 14px" }}>{children}</h2>;
}

function initialsFrom(e: EmployeeApi | null): string {
  return e ? initialsOf(e.firstName, e.lastName) : "?";
}

function displayHeaderName(payload: MyProfileApiResponse): string {
  const e = payload.employee;
  if (!e) return "—";
  const dn = payload.profile.displayName?.trim();
  if (dn) return dn;
  return `${e.firstName} ${e.lastName}`.trim() || "—";
}

export function MyProfileEditForm() {
  const router = useRouter();
  const pathname = usePathname();
  const base = essBaseFromPathname(pathname);
  const profileViewHref = joinEssPath(base, "my-profile");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [payload, setPayload] = useState<MyProfileApiResponse | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/my-profile", { credentials: "include", cache: "no-store" });
      if (res.status === 401) {
        setError("Sign in to edit your profile.");
        setPayload(null);
        return;
      }
      if (res.status === 404) {
        setError("No employee record is linked to your login. Contact HR to link your account.");
        setPayload(null);
        return;
      }
      if (!res.ok) {
        setError("Could not load profile.");
        setPayload(null);
        return;
      }
      const j = (await res.json()) as MyProfileApiResponse;
      setPayload(j);
    } catch {
      setError("Could not load profile.");
      setPayload(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const s = (name: string) => {
      const v = fd.get(name);
      return v == null ? "" : String(v).trim();
    };
    const body = {
      firstName: s("firstName") || undefined,
      lastName: s("lastName") || undefined,
      displayName: s("displayName") || null,
      gender: s("gender") || null,
      country: s("country") || null,
      state: s("state") || null,
      preferredLanguage: s("language") || null,
      timeZone: s("timeZone") || null,
      personalEmail: s("personalEmail") || null,
      personalPhone: s("phoneNumber") || null,
      homeAddress: s("currentAddress") || null,
      permanentAddress: s("permanentAddress") || null,
      emergencyName: s("emergencyContactName") || null,
      emergencyRelationship: s("emergencyRelation") || null,
      emergencyPhone: s("emergencyPhone") || null,
    };
    try {
      const res = await fetch("/api/my-profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const t = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(t.error || `Save failed (${res.status})`);
      }
      toast.success("Profile saved");
      router.push(profileViewHref);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    }
  }

  if (loading) {
    return (
      <div className="hv" data-page="self-service">
        <div className="ph"><div><h1>Profile</h1></div></div>
        <div className="empty" role="status"><HvIcon name="clock" />Loading…</div>
      </div>
    );
  }

  if (error || !payload?.employee) {
    return (
      <div className="hv" data-page="self-service">
        <div className="ph"><div><h1>Profile</h1></div></div>
        <div className="info amber"><HvIcon name="alert" />{error ?? "Unable to load profile."}</div>
        <div><Link href={joinEssPath(base, "dashboard")} className="back">Back to dashboard</Link></div>
      </div>
    );
  }

  const e = payload.employee;
  const p = payload.profile;
  const email = e.email?.trim() || "";

  return (
    <form className="hv" data-page="self-service" onSubmit={handleSubmit}>
      <div className="ph">
        <div><h1>Profile</h1></div>
        <div className="actions">
          <Link href={profileViewHref} className="btn">
            Cancel
          </Link>
          <button type="submit" className="btn primary">
            <HvIcon name="check" />Save
          </button>
        </div>
      </div>

      <section className="card">
        <div className={styles.head}>
          <span className="avatar lg" aria-hidden>{initialsFrom(e)}</span>
          <div style={{ minWidth: 0 }}>
            <h2>{displayHeaderName(payload)}</h2>
            <p>{email || "—"}</p>
          </div>
        </div>

        <div className={kit.auto}>
          <FormField id="firstName" label="First Name" defaultValue={e.firstName} />
          <FormField id="lastName" label="Last Name" defaultValue={e.lastName} />
          <FormField
            id="displayName"
            label="Display Name"
            defaultValue={p.displayName ?? `${e.firstName} ${e.lastName}`.trim()}
          />
          <FormField id="gender" label="Gender" defaultValue={p.gender ?? ""} />
          <FormField id="country" label="Country/Region" defaultValue={p.country ?? ""} />
          <FormField id="state" label="State" defaultValue={p.state ?? ""} />
          <FormField id="language" label="Language" defaultValue={p.preferredLanguage ?? ""} />
          <FormField id="timeZone" label="Time Zone" defaultValue={p.timeZone ?? ""} />
        </div>

        <SectionTitle>Contact Details</SectionTitle>
        <div className={kit.auto}>
          <FormField id="personalEmail" label="Personal Email" defaultValue={p.personalEmail ?? ""} />
          <FormField id="phoneNumber" label="Phone Number" defaultValue={p.personalPhone ?? e.phone ?? ""} />
          <FormField id="currentAddress" label="Current Address" defaultValue={p.homeAddress ?? ""} />
          <FormField id="permanentAddress" label="Permanent Address" defaultValue={p.permanentAddress ?? ""} />
        </div>

        <SectionTitle>Emergency Contact</SectionTitle>
        <div className={kit.auto}>
          <FormField
            id="emergencyContactName"
            label="Contact Name"
            defaultValue={p.emergencyName ?? ""}
          />
          <FormField
            id="emergencyRelation"
            label="Relation"
            defaultValue={p.emergencyRelationship ?? ""}
          />
          <FormField id="emergencyPhone" label="Contact Phone" defaultValue={p.emergencyPhone ?? ""} />
        </div>

        <div className={kit.formEnd} style={{ marginTop: 20 }}>
          <Link href={profileViewHref} className="btn">
            Cancel
          </Link>
          <button type="submit" className="btn primary">
            Save
          </button>
        </div>
      </section>
    </form>
  );
}
