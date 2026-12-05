import { viewData } from "@/lib/backend";
import Link from "next/link";
import { redirect } from "next/navigation";

import { kit } from "@/features/hr-operations/hv-kit";
import { HvIcon } from "@/features/hv/HvIcon";
import { EMPLOYEE_ESS_BASE, joinEssPath } from "@/lib/ess-base";
import { getAuthLoginUrl } from "@/lib/auth-login-url";
import { buildMyProfilePayload } from "@/server/ess/my-profile-payload";
import { getAppUser } from "@/server/auth/get-app-user";
import { getEssBasePath } from "@/server/ess-base-path";
import { publicPhotoUrl } from "@/server/services/employee-photo-storage";

import { ProfileAvatarUpload } from "./_components/profile-avatar-upload";
import styles from "./_components/profile.module.css";
import { initialsOf } from "@/lib/initials";

// Markup follows the prototype language (new screens/self-service.html); rendered inside the ESS layout's `.hv`.
function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <small>{label}</small>
      <b>{value}</b>
    </div>
  );
}

function FormFieldReadonly({ label, value, id }: { label: string; value: string; id: string }) {
  return (
    <div className="f">
      <label htmlFor={id}>{label}</label>
      <input id={id} readOnly value={value} className={`input ${styles.readonly}`} />
    </div>
  );
}

function dash(s: string | null | undefined): string {
  const t = (s ?? "").trim();
  return t.length ? t : "—";
}

const initialsFrom = (first: string, last: string): string => initialsOf(first, last);

export default async function EmployeeSelfServiceMyProfilePage() {
  const user = await getAppUser();
  if (!user) {
    redirect(getAuthLoginUrl());
  }

  const base = await getEssBasePath();
  const PROFILE_EDIT_HREF = joinEssPath(base, "my-profile/edit");
  const ESS_DASHBOARD_HREF =
    base === EMPLOYEE_ESS_BASE
      ? "/Employee/Dashboard"
      : "/Admin/EmployeeSelfService/dashboard";

  const profileData = await viewData<{ employee: { id: string; employeeDetails: unknown } | null; payload: Awaited<ReturnType<typeof buildMyProfilePayload>> | null }>("ess-profile");
  const employee = profileData.employee;

  if (!employee) {
    return (
      <>
        <div className="ph"><div><h1>Profile</h1></div></div>
        <div className="info amber">
          <HvIcon name="alert" />
          <span>
            No employee record is linked to your login. Ask HR to assign your account to an employee
            record (User → Employee via userId), then return here.
          </span>
        </div>
        <div><Link href={ESS_DASHBOARD_HREF} className="back">Back to dashboard</Link></div>
      </>
    );
  }

  const payload = profileData.payload!;
  const e = payload.employee!;
  const p = payload.profile;

  const combinedName = `${e.firstName} ${e.lastName}`.trim();
  const displayName = dash(p.displayName) !== "—" ? p.displayName!.trim() : combinedName || "—";
  const headerName = displayName;
  const emailLine = dash(e.email ?? user.email ?? undefined);

  const details = (employee.employeeDetails ?? {}) as Record<string, unknown>;
  const photoRel = typeof details.employeePhoto === "string" ? details.employeePhoto : null;
  const photoUrl = publicPhotoUrl(photoRel);

  return (
    <>
      <div className="ph">
        <div><h1>Profile</h1></div>
        <div className="actions">
          <Link href={PROFILE_EDIT_HREF} className="btn primary"><HvIcon name="edit" />Edit</Link>
        </div>
      </div>

      <section className="card">
        <div className={styles.head}>
          <ProfileAvatarUpload
            initialPhotoUrl={photoUrl}
            initials={initialsFrom(e.firstName, e.lastName)}
          />
          <div style={{ minWidth: 0 }}>
            <h2>{headerName}</h2>
            <p>{emailLine}</p>
          </div>
        </div>

        <div className="kv2">
          <Field label="First Name" value={dash(e.firstName)} />
          <Field label="Last Name" value={dash(e.lastName)} />
          <Field label="Display Name" value={dash(p.displayName) !== "—" ? p.displayName!.trim() : combinedName} />
          <Field label="Gender" value={dash(p.gender)} />
          <Field label="Country/Region" value={dash(p.country)} />
          <Field label="State" value={dash(p.state)} />
          <Field label="Language" value={dash(p.preferredLanguage)} />
          <Field label="Time Zone" value={dash(p.timeZone)} />
        </div>

        <h2 className="sect" style={{ margin: "24px 0 14px" }}>Contact Details</h2>
        <div className={kit.auto}>
          <FormFieldReadonly id="personal-email" label="Personal Email" value={dash(p.personalEmail)} />
          <FormFieldReadonly
            id="phone-number"
            label="Phone Number"
            value={p.personalPhone?.trim() || e.phone?.trim() || "—"}
          />
          <FormFieldReadonly id="current-address" label="Current Address" value={dash(p.homeAddress)} />
          <FormFieldReadonly id="permanent-address" label="Permanent Address" value={dash(p.permanentAddress)} />
        </div>

        <h2 className="sect" style={{ margin: "24px 0 14px" }}>Emergency Contact</h2>
        <div className={kit.auto}>
          <FormFieldReadonly id="emergency-name" label="Contact Name" value={dash(p.emergencyName)} />
          <FormFieldReadonly id="emergency-relation" label="Relation" value={dash(p.emergencyRelationship)} />
          <FormFieldReadonly id="emergency-phone" label="Contact Phone" value={dash(p.emergencyPhone)} />
        </div>

        <div className={kit.formEnd} style={{ marginTop: 20 }}>
            <Link href={ESS_DASHBOARD_HREF} className="btn">
              Cancel
            </Link>
            <Link href={PROFILE_EDIT_HREF} className="btn primary">
              Edit Request
            </Link>
        </div>
      </section>
    </>
  );
}
