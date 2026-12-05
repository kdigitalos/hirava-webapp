"use client";

// Employee My Profile. Markup follows the approved prototype language (new screens/self-service.html
// header + candidate-profile.html person layout: summary strip, pill tabs, info grids). Data,
// edit modals, API calls and behaviour are unchanged from the original page.
import { useState, type ReactNode } from "react";

import { HvTabs } from "@/features/hr-operations/hv-kit";
import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp } from "@/features/hv/primitives";

import { AssetRowActions } from "./AssetActions";
import { CompanyPoliciesTab } from "./CompanyPoliciesTab";
import { DocumentTab } from "./document-tab";
import { EditBankInfoModal } from "./EditBankInfoModal";
import { EditEmployeeInfoModal } from "./EditEmployeeInfoModal";
import { EditFieldsModal, type FieldSpec } from "./EditFieldsModal";
import { ProfileAvatar } from "./ProfileAvatar";
import { avatarInitials } from "@/lib/initials";
import { ProfileChangeRequestBanner } from "./ProfileChangeRequestBanner";
import { ResignationModal } from "./ResignationForm";
import { MyExit } from "@/features/offboarding/OffboardingPanel";
import { MyCareerHistory } from "@/features/job-changes/JobChanges";
import type { EmployeeProfileViewModel, RequestHistoryEntry } from "./profile-view-model";
import css from "./profile.module.css";

const TABS = ["Personal", "Job", "Document", "Request", "Asset", "Company policies"] as const;
export type EmployeeProfileTab = (typeof TABS)[number];
type Tab = EmployeeProfileTab;
const TAB_ITEMS = TABS.map((t) => [t, t] as const);

// ── Field (label / value pair inside a `.kv2` grid) ─────────────────────────

function Field({ label, value, wide }: {
  label: string;
  value?: string;
  placeholder?: string;
  wide?: boolean;
}) {
  const display = value?.trim() || "";
  return (
    <div className={wide ? css.kvWide : undefined}>
      <small>{label}</small>
      {display ? <b>{display}</b> : <b className={css.none}>—</b>}
    </div>
  );
}

// ── Section card ──────────────────────────────────────────────────────────────

function SectionCard({
  icon,
  title,
  children,
  className,
  showEdit = true,
  onEdit,
}: {
  icon?: string;
  title: string;
  children: ReactNode;
  className?: string;
  showEdit?: boolean;
  onEdit?: () => void;
}) {
  return (
    <section className={`card ${className ?? ""}`.trim()}>
      <div className="ch">
        {icon ? <span className="sq"><HvIcon name={icon} /></span> : null}
        <h3>{title}</h3>
        {showEdit ? (
          <div className="r">
            <button
              type="button"
              className="ibtn"
              onClick={onEdit}
              disabled={!onEdit}
              aria-label={`Edit ${title}`}
              title={`Edit ${title}`}
            >
              <HvIcon name="edit" />
            </button>
          </div>
        ) : null}
      </div>
      <div className="kv2">{children}</div>
    </section>
  );
}

// ── Request tab helpers ───────────────────────────────────────────────────────

const REQUEST_ICON: Record<RequestHistoryEntry["icon"], string> = {
  phone: "phone",
  mail: "mail",
  info: "help",
  document: "file",
};

function RequestHistoryItem({ entry }: { entry: RequestHistoryEntry }) {
  const status =
    entry.status === "Approved"
      ? { chip: "chip green dot", label: "Approved" }
      : entry.status === "Rejected"
        ? { chip: "chip red dot", label: "Rejected" }
        : { chip: "chip amber dot", label: "Pending" };

  return (
    <div className={css.reqItem}>
      <div className={css.reqHead}>
        <span className="sq"><HvIcon name={REQUEST_ICON[entry.icon]} /></span>
        <div className={css.docName}>
          <b>{entry.title}</b>
          <small>Request ID: {entry.requestId}.{entry.category}</small>
        </div>
        <span className={status.chip}>{status.label}</span>
      </div>

      <div className="kv2">
        {entry.fields.map((field) => (
          <div key={field.label}><small>{field.label}</small><b>{field.value}</b></div>
        ))}
      </div>

      <div className={css.reason}><b>Reason:</b> <span>{entry.reason}</span></div>

      <div className="kv2">
        <div><small>Submitted</small><b>{entry.submittedDate}</b></div>
        {entry.processedDate ? <div><small>Processed</small><b>{entry.processedDate}</b></div> : null}
        {entry.processedBy ? <div><small>Processed by</small><b>{entry.processedBy}</b></div> : null}
      </div>
    </div>
  );
}

// ── Asset tab helpers ─────────────────────────────────────────────────────────

function StatusPill({ status }: { status: "Allocated" | "Returned" | "Pending" }) {
  const tone = status === "Allocated" ? "green" : status === "Returned" ? "grey" : "amber";
  return <span className={`chip dot ${tone}`}>{status}</span>;
}

function StatePill({ state }: { state: "Good" | "Damaged" | "Fair" }) {
  const tone = state === "Good" ? "green" : state === "Damaged" ? "red" : "amber";
  return <span className={`chip ${tone}`}>{state}</span>;
}

function Kpi({ label, value, icon, tone, sub }: { label: string; value: number; icon: string; tone?: string; sub?: string }) {
  return (
    <div className="card kpi lift">
      <div className="k-top"><span className={`k-ico ${tone ?? ""}`}><HvIcon name={icon} /></span>{label}</div>
      <div className="k-val"><CountUp value={value} /></div>
      {sub ? <div className="k-sub">{sub}</div> : null}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function EmployeeMyProfileView({
  profile,
  initialTab,
}: {
  profile: EmployeeProfileViewModel;
  initialTab?: Tab;
}) {
  const [activeTab, setActiveTab] = useState<Tab>(initialTab ?? "Personal");
  const [resignationOpen, setResignationOpen] = useState(false);
  const [editEmployeeInfoOpen, setEditEmployeeInfoOpen] = useState(false);
  const [editBankInfoOpen, setEditBankInfoOpen] = useState(false);
  const [editBasicOpen, setEditBasicOpen] = useState(false);
  const [editContactOpen, setEditContactOpen] = useState(false);
  const [editEmergencyOpen, setEditEmergencyOpen] = useState(false);
  const [editGovIdsOpen, setEditGovIdsOpen] = useState(false);
  const [editPastExpOpen, setEditPastExpOpen] = useState(false);
  const [editEducationOpen, setEditEducationOpen] = useState(false);

  const basicFields: FieldSpec[] = [
    { key: "dateOfBirth", label: "Date of Birth", type: "date", placeholder: "YYYY-MM-DD" },
    { key: "nationality", label: "Nationality", placeholder: "e.g. Indian" },
    {
      key: "maritalStatus",
      label: "Marital Status",
      type: "select",
      options: [
        { value: "Single", label: "Single" },
        { value: "Married", label: "Married" },
        { value: "Divorced", label: "Divorced" },
        { value: "Widowed", label: "Widowed" },
      ],
    },
  ];

  const contactFields: FieldSpec[] = [
    { key: "personalEmail", label: "Personal Email", type: "email", placeholder: "you@example.com", fullWidth: true },
    { key: "personalPhone", label: "Personal Phone", type: "tel", inputMode: "tel", placeholder: "+91 …" },
    { key: "homeAddress", label: "Home Address", type: "textarea", placeholder: "Street, City, ZIP", fullWidth: true },
  ];

  const emergencyFields: FieldSpec[] = [
    { key: "emergencyName", label: "Name", placeholder: "Full name" },
    { key: "emergencyRelationship", label: "Relationship", placeholder: "e.g. Spouse, Parent" },
    { key: "emergencyPhone", label: "Personal Phone", type: "tel", inputMode: "tel", placeholder: "+91 …" },
    { key: "emergencyEmail", label: "Email", type: "email", placeholder: "contact@example.com" },
  ];

  const govIdFields: FieldSpec[] = [
    { key: "socialSecurityNumber", label: "Social Security Number", placeholder: "Enter SSN", stripMask: true },
    { key: "driversLicense", label: "Driver's License", placeholder: "Enter license number", stripMask: true },
    { key: "passportNumber", label: "Passport Number", placeholder: "Enter passport number", stripMask: true, fullWidth: true },
  ];

  const pastExperienceFields: FieldSpec[] = [
    { key: "pastCompanyName", label: "Company Name", placeholder: "Enter Company Name", fullWidth: true },
    { key: "pastJobTitle", label: "Job Title / Role", placeholder: "Enter Job Title" },
    {
      key: "pastEmploymentType",
      label: "Employment Type",
      type: "select",
      options: [
        { value: "Full time", label: "Full time" },
        { value: "Part time", label: "Part time" },
        { value: "Contract", label: "Contract" },
        { value: "Intern", label: "Intern" },
        { value: "Consultant", label: "Consultant" },
      ],
    },
    { key: "pastStartDate", label: "Start Date", placeholder: "month/year (e.g. 06/2021)" },
    { key: "pastEndDate", label: "End Date", placeholder: "month/year (or 'Present')" },
    { key: "pastLocation", label: "Location", placeholder: "City, Country", fullWidth: true },
    {
      key: "pastResponsibilities",
      label: "Responsibilities / Summary",
      type: "textarea",
      placeholder: "Describe your key responsibilities and achievements…",
      fullWidth: true,
    },
  ];

  const educationFields: FieldSpec[] = [
    { key: "degree", label: "Degree / Qualification", placeholder: "e.g. B.Tech, MBA" },
    { key: "fieldOfStudy", label: "Field of study", placeholder: "e.g. Computer Science" },
    { key: "institution", label: "Institution / University", placeholder: "Enter institution name", fullWidth: true },
    { key: "eduStartDate", label: "Start Date", placeholder: "Year (e.g. 2019)" },
    { key: "eduEndDate", label: "End Date", placeholder: "Year (e.g. 2023)" },
    { key: "grade", label: "Grade / CGPA / Percentage", placeholder: "e.g. 3.8 GPA, 85%, First Class" },
    {
      key: "modeOfStudy",
      label: "Mode of study",
      type: "select",
      options: [
        { value: "Full time", label: "Full time" },
        { value: "Part time", label: "Part time" },
        { value: "Online", label: "Online" },
        { value: "Distance", label: "Distance" },
      ],
    },
    { key: "eduLocation", label: "Location", placeholder: "City, Country", fullWidth: true },
  ];

  return (
    <div className="hv" data-page="self-service">
      <div className="ph">
        <div><h1>My Profile</h1></div>
        <div className="actions">
          <button type="button" className="btn no" onClick={() => setResignationOpen(true)}>
            <HvIcon name="door" />
            Submit resignation
          </button>
        </div>
      </div>

      <ProfileChangeRequestBanner />

      {/* Profile header */}
      <section className={`card welcome ${css.hero}`}>
        <ProfileAvatar src={profile.pictureUrl} initials={avatarInitials(profile.displayName, profile.initials)} />
        <div className={css.heroText}>
          <h2>
            {profile.displayName}{" "}
            <span className={css.heroCode}>( {profile.employeeCode} )</span>
          </h2>
          <p>{profile.jobTitle}</p>
          <p>Joined: <b>{profile.joinedLabel}</b></p>
        </div>
      </section>
      <div className="met">
        <div><small>Department</small><b>{profile.department}</b></div>
        <div><small>Email</small><b title={profile.workEmail}>{profile.workEmail}</b></div>
        <div><small>Manager</small><b>{profile.managerName}</b></div>
        <div><small>Phone</small><b>{profile.workPhone}</b></div>
      </div>

      <MyCareerHistory />
      <MyExit refreshKey={resignationOpen} />

      {/* Tabs */}
      <HvTabs items={TAB_ITEMS} value={activeTab} onChange={setActiveTab} label="Profile sections" />

      {/* Personal tab */}
      {activeTab === "Personal" ? (
        <div className={css.pairs}>
          <SectionCard icon="help" title="Basic information" onEdit={() => setEditBasicOpen(true)}>
            <Field label="Date Of Birth" value={profile.dateOfBirth} placeholder="Aug 14 ,1997" />
            <Field label="Nationality" value={profile.nationality} placeholder="Indian" />
            <Field label="Marital Status" value={profile.maritalStatus} placeholder="Single" />
          </SectionCard>

          <SectionCard icon="phone" title="Contact information" onEdit={() => setEditContactOpen(true)}>
            <Field label="Personal Email" value={profile.personalEmail} placeholder="example@email.com" />
            <Field label="Personal Phone" value={profile.personalPhone} placeholder="—" />
            <Field wide label="Home Address" value={profile.homeAddress.replace("\n", ", ")} placeholder="Street, City" />
          </SectionCard>

          <SectionCard icon="alert" title="Emergency Contact" onEdit={() => setEditEmergencyOpen(true)}>
            <Field label="Name" value={profile.emergencyName} placeholder="Enter name" />
            <Field label="Personal Phone" value={profile.emergencyPhone} placeholder="—" />
            <Field label="Email" value={profile.emergencyEmail} placeholder="—" />
            <Field label="Relationship" value={profile.emergencyRelationship} placeholder="—" />
          </SectionCard>

          <SectionCard icon="shield" title="Government IDs" onEdit={() => setEditGovIdsOpen(true)}>
            <Field label="Social Security Number" value={profile.socialSecurityNumber} placeholder="—" />
            <Field label="Driver's License" value={profile.driversLicense} placeholder="—" />
            <Field label="Passport Number" value={profile.passportNumber} placeholder="—" />
          </SectionCard>

          <SectionCard icon="brief" title="Past Experience" onEdit={() => setEditPastExpOpen(true)}>
            <Field label="Company Name" value={profile.pastCompanyName} placeholder="Enter Company Name" />
            <Field label="Job Title / Role" value={profile.pastJobTitle} placeholder="Enter Job Title" />
            <Field label="Employment Type" value={profile.pastEmploymentType} placeholder="Enter Job Title" />
            <Field label="Location" value={profile.pastLocation} placeholder="City,Country" />
            <Field label="Start Date" value={profile.pastStartDate} placeholder="month/year (Currently Working Here)" />
            <Field label="End Date" value={profile.pastEndDate} placeholder="month/year" />
            <Field wide label="Responsibilities / Summary" value={profile.pastResponsibilities} placeholder="Describe Your Key responsibilities and achievements…." />
          </SectionCard>

          <SectionCard icon="layers" title="Educational Details" onEdit={() => setEditEducationOpen(true)}>
            <Field label="Degree / Qualification" value={profile.degree} placeholder="Select Degree" />
            <Field label="Field of study / Specialization" value={profile.fieldOfStudy} placeholder="E.g., Computer science, Business Administration" />
            <Field label="Institution / University Name" value={profile.institution} placeholder="Enter Institution name" />
            <Field label="Grade / CGPA /Percentage" value={profile.grade} placeholder="eg., 3GPA, 85%, First Class" />
            <Field label="Start Date" value={profile.eduStartDate} placeholder="Select start year" />
            <Field label="End Date" value={profile.eduEndDate} placeholder="select Ending year" />
            <Field label="Mode of study" value={profile.modeOfStudy} placeholder="select mode of study" />
            <Field label="Location" value={profile.eduLocation} placeholder="City, Country" />
          </SectionCard>
        </div>
      ) : activeTab === "Job" ? (
        <>
          {/* Employee information – full width */}
          <SectionCard icon="help" title="Employee information" onEdit={() => setEditEmployeeInfoOpen(true)}>
            <Field label="Employee id" value={profile.employeeCode} placeholder="—" />
            <Field label="Job Title" value={profile.jobTitle} placeholder="—" />
            <Field label="Department" value={profile.department} placeholder="—" />
            <Field label="Employeement Type" value={profile.employmentType} placeholder="—" />
            <Field label="Location" value={profile.workLocation} placeholder="—" />
            <Field label="Work Schedule" value={profile.workSchedule} placeholder="—" />
          </SectionCard>

          <div className={css.quads}>
            <SectionCard icon="cal" title="Important dates" showEdit={false}>
              <Field label="Join Date" value={profile.joinDate} placeholder="—" />
              <Field label="Last Promotion" value={profile.lastPromotionDate} placeholder="—" />
            </SectionCard>

            <SectionCard icon="wallet" title="Compensation overview" showEdit={false}>
              <Field label="Salary band" value={profile.salaryBand} placeholder="—" />
              <Field label="Pay frequency" value={profile.payFrequency} placeholder="—" />
            </SectionCard>

            <SectionCard icon="building" title="Bank Information" onEdit={() => setEditBankInfoOpen(true)}>
              <Field label="Bank Name" value={profile.bankName} placeholder="—" />
              <Field label="Account Number" value={profile.bankAccountNumber} placeholder="—" />
              <Field label="Routing Number" value={profile.bankRoutingNumber} placeholder="—" />
            </SectionCard>

            <SectionCard icon="users" title="Reporting Structure" showEdit={false}>
              <Field
                label={`${profile.managerName} (Manager)`}
                value={profile.managerEmail}
                placeholder="—"
              />
              <Field label="Direct report" value={profile.directReports} placeholder="—" />
            </SectionCard>
          </div>

          {/* Benefits & perks – full width */}
          <section className="card">
            <div className="ch"><span className="sq"><HvIcon name="star" /></span><h3>Benefits &amp; perks</h3></div>
            <div className={css.benefits}>
              {profile.benefits.map((benefit) => (
                <div key={benefit} className={css.benefit}>
                  <span className={css.benefitDot} />
                  <span>{benefit}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : activeTab === "Document" ? (
        <DocumentTab
          initialDocuments={profile.myDocuments}
          requiredDocuments={profile.requiredDocuments}
          canUpload={profile.employeeId !== null}
        />
      ) : activeTab === "Request" ? (
        <>
          <div className="kpis">
            <Kpi label="Total Requests" value={profile.requestStats.total} icon="file" />
            <Kpi label="Pending" value={profile.requestStats.pending} icon="clock" tone="ic-amber" />
            <Kpi label="Approved" value={profile.requestStats.approved} icon="check" tone="ic-green" />
            <Kpi label="Rejected" value={profile.requestStats.rejected} icon="x" tone="ic-red" />
          </div>

          {/* Request History */}
          <section className="card">
            <div className="ch"><span className="sq"><HvIcon name="file" /></span><h3>Request History</h3></div>
            {profile.requestHistory.length === 0 ? (
              <div className="empty"><HvIcon name="inbox" />No requests yet.</div>
            ) : (
              <div className={css.docGrid}>
                {profile.requestHistory.map((entry) => (
                  <RequestHistoryItem key={entry.id} entry={entry} />
                ))}
              </div>
            )}
          </section>
        </>
      ) : activeTab === "Company policies" ? (
        <CompanyPoliciesTab
          allPolicies={profile.allPolicies}
          recentlyViewedPolicies={profile.recentlyViewedPolicies}
        />
      ) : activeTab === "Asset" ? (
        <>
          <div className="kpis">
            <Kpi label="Total Assets" value={profile.assetStats.totalAssets} icon="package" sub="Currently assigned" />
            <Kpi label="Temporary Assignments" value={profile.assetStats.temporaryAssignments} icon="clock" tone="ic-amber" sub="Require return" />
            <Kpi label="Overdue Returns" value={profile.assetStats.overdueReturns} icon="alert" tone="ic-red" sub="Action required" />
          </div>

          {/* Assigned Assets table */}
          <section className="card flush">
            <div className="ch"><h3>Assigned Assets</h3><p>All assets currently in your possession</p></div>
            <div className="tw" style={{ marginTop: 14 }}>
              <table>
                <thead>
                  <tr>
                    <th>Asset</th>
                    <th>Name</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>State</th>
                    <th>Assigned Date</th>
                    <th>Return By</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {profile.assignedAssets.map((asset) => (
                    <tr key={asset.id}>
                      <td><b className={css.code}>{asset.assetCode}</b></td>
                      <td>{asset.name}</td>
                      <td>{asset.category}</td>
                      <td><StatusPill status={asset.status} /></td>
                      <td><StatePill state={asset.state} /></td>
                      <td>{asset.assignedDate}</td>
                      <td>{asset.returnBy}</td>
                      <td>
                        <AssetRowActions
                          assignmentId={asset.id}
                          assetId={asset.assetId}
                          assetName={asset.name}
                          reporterEmployeeId={profile.employeeId ?? ""}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Asset Care Guidelines */}
          <section className="card">
            <div className="ch"><span className="sq"><HvIcon name="shield" /></span><h3>Asset Care Guidelines</h3></div>
            <ul className={css.guides}>
              {profile.assetCareGuidelines.map((guideline) => (
                <li key={guideline}><HvIcon name="check" /><span>{guideline}</span></li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <div className="empty"><HvIcon name="inbox" /><span><b>{activeTab}</b> content will appear here.</span></div>
      )}

      <ResignationModal
        open={resignationOpen}
        onClose={() => setResignationOpen(false)}
        employeeId={profile.employeeId}
        employeeCode={profile.employeeCode}
        displayName={profile.displayName}
        department={profile.department}
        managerName={profile.managerName}
      />

      <EditEmployeeInfoModal
        open={editEmployeeInfoOpen}
        onClose={() => setEditEmployeeInfoOpen(false)}
        initial={{
          employeeCode: profile.employeeCode,
          jobTitle: profile.jobTitle,
          department: profile.department,
          employmentType: profile.employmentType,
          workLocation: profile.workLocation,
          workSchedule: profile.workSchedule,
        }}
      />

      <EditBankInfoModal
        open={editBankInfoOpen}
        onClose={() => setEditBankInfoOpen(false)}
        initial={{
          bankName: profile.bankName,
          bankAccountNumber: profile.bankAccountNumber,
          bankRoutingNumber: profile.bankRoutingNumber,
        }}
      />

      <EditFieldsModal
        open={editBasicOpen}
        onClose={() => setEditBasicOpen(false)}
        title="Edit Basic Information"
        description="Your core personal details."
        fields={basicFields}
        initial={{
          dateOfBirth: profile.dateOfBirth,
          nationality: profile.nationality,
          maritalStatus: profile.maritalStatus,
        }}
      />

      <EditFieldsModal
        open={editContactOpen}
        onClose={() => setEditContactOpen(false)}
        title="Edit Contact Information"
        description="How we can reach you outside of work."
        fields={contactFields}
        initial={{
          personalEmail: profile.personalEmail,
          personalPhone: profile.personalPhone,
          homeAddress: profile.homeAddress,
        }}
      />

      <EditFieldsModal
        open={editEmergencyOpen}
        onClose={() => setEditEmergencyOpen(false)}
        title="Edit Emergency Contact"
        description="Who we should contact in an emergency."
        fields={emergencyFields}
        initial={{
          emergencyName: profile.emergencyName,
          emergencyRelationship: profile.emergencyRelationship,
          emergencyPhone: profile.emergencyPhone,
          emergencyEmail: profile.emergencyEmail,
        }}
      />

      <EditFieldsModal
        open={editGovIdsOpen}
        onClose={() => setEditGovIdsOpen(false)}
        title="Edit Government IDs"
        description="These values are stored encrypted-at-rest."
        fields={govIdFields}
        initial={{
          socialSecurityNumber: profile.socialSecurityNumber,
          driversLicense: profile.driversLicense,
          passportNumber: profile.passportNumber,
        }}
      />

      <EditFieldsModal
        open={editPastExpOpen}
        onClose={() => setEditPastExpOpen(false)}
        title="Edit Past Experience"
        description="Your most recent prior role (used for onboarding records)."
        fields={pastExperienceFields}
        initial={{
          pastCompanyName: profile.pastCompanyName,
          pastJobTitle: profile.pastJobTitle,
          pastEmploymentType: profile.pastEmploymentType,
          pastStartDate: profile.pastStartDate,
          pastEndDate: profile.pastEndDate,
          pastLocation: profile.pastLocation,
          pastResponsibilities: profile.pastResponsibilities,
        }}
      />

      <EditFieldsModal
        open={editEducationOpen}
        onClose={() => setEditEducationOpen(false)}
        title="Edit Educational Details"
        description="Highest qualification on record."
        fields={educationFields}
        initial={{
          degree: profile.degree,
          fieldOfStudy: profile.fieldOfStudy,
          institution: profile.institution,
          eduStartDate: profile.eduStartDate,
          eduEndDate: profile.eduEndDate,
          grade: profile.grade,
          modeOfStudy: profile.modeOfStudy,
          eduLocation: profile.eduLocation,
        }}
      />
    </div>
  );
}
