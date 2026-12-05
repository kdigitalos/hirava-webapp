"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "@/lib/toast";

import { HvIcon } from "@/features/hv/HvIcon";

import pm from "./profile.module.css";
import { EditButton, ProfileSummaryCard, ReadField } from "./profile-summary";

import type { PayrollResponse, PayrollSnapshot } from "../_lib/payroll-types";
import { apiRowToProfileCard, buildBasicInfoFormFromApi, type ApiEmployeeProfileRow } from "../_lib/profile-from-api";

function formatInr(n: number | null): string {
  if (n === null) return "Not provided";
  try {
    return `₹${Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
  } catch {
    return `₹${n}`;
  }
}

function StaticField({ label, value, className }: { label: string; value: string; className?: string }) {
  return <ReadField label={label} value={value || "Not provided"} className={className} />;
}

function SaveCancel({ saving, onCancel, onSave }: { saving: boolean; onCancel: () => void; onSave: () => void }) {
  return (
    <>
      <button type="button" className="btn sm" disabled={saving} onClick={onCancel}>
        Cancel
      </button>
      <button type="button" className="btn primary sm" disabled={saving} onClick={onSave}>
        Save
      </button>
    </>
  );
}

export function PayrollTab({
  employeeId,
  employeeRow,
  onEditPersonalDetails,
}: {
  employeeId: string;
  employeeRow: ApiEmployeeProfileRow;
  onEditPersonalDetails: () => void;
}) {
  const header = apiRowToProfileCard(employeeRow);
  const basic = useMemo(() => buildBasicInfoFormFromApi(employeeRow), [employeeRow]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [data, setData] = useState<PayrollResponse | null>(null);

  const [compEdit, setCompEdit] = useState(false);
  const [compForm, setCompForm] = useState<PayrollSnapshot | null>(null);
  const [compCommitted, setCompCommitted] = useState<PayrollSnapshot | null>(null);

  const [benEdit, setBenEdit] = useState(false);
  const [benSel, setBenSel] = useState<Set<string>>(new Set());
  const [benCommitted, setBenCommitted] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    setErr(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/employees/${encodeURIComponent(employeeId)}/payroll`);
      if (!res.ok) {
        if (res.status === 404) {
          setErr("Employee not found.");
          setData(null);
          return;
        }
        const t = await res.text();
        throw new Error(t || `Failed (${res.status})`);
      }
      const j = (await res.json()) as PayrollResponse;
      setData(j);
      setCompForm(j.payroll);
      setCompCommitted({ ...j.payroll });
      const s = new Set(j.payroll.benefits);
      setBenSel(s);
      setBenCommitted(new Set(s));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not load payroll");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  useEffect(() => {
    void load();
  }, [load]);

  const syncFromPayload = (j: PayrollResponse) => {
    setData(j);
    setCompForm(j.payroll);
    setCompCommitted({ ...j.payroll });
    const s = new Set(j.payroll.benefits);
    setBenSel(s);
    setBenCommitted(new Set(s));
  };

  const patchPayroll = async (body: Record<string, unknown>) => {
    const res = await fetch(`/api/employees/${encodeURIComponent(employeeId)}/payroll`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      let msg = await res.text();
      try {
        const o = JSON.parse(msg) as { error?: string };
        if (o.error) msg = o.error;
      } catch {
        /* keep */
      }
      throw new Error(msg || `Request failed (${res.status})`);
    }
    const j = (await res.json()) as PayrollResponse;
    syncFromPayload(j);
  };

  const saveCompensation = async () => {
    if (!compForm || saving) return;
    setSaving(true);
    try {
      await patchPayroll({
        payFrequency: compForm.payFrequency,
        grossSalary: compForm.grossSalary,
        deductionsAmount: compForm.deductionsAmount,
        deductionsDescription: compForm.deductionsDescription,
        netPay: compForm.netPay,
        taxRegime: compForm.taxRegime,
        bankAccountMasked: compForm.bankAccountMasked,
      });
      setCompEdit(false);
      toast.success("Compensation saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    } finally { setSaving(false); }
  };

  const cancelCompensation = () => {
    if (compCommitted) setCompForm({ ...compCommitted });
    setCompEdit(false);
  };

  const saveBenefits = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await patchPayroll({ benefits: Array.from(benSel) });
      setBenEdit(false);
      toast.success("Benefits saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    } finally { setSaving(false); }
  };

  const cancelBenefits = () => {
    setBenSel(new Set(benCommitted));
    setBenEdit(false);
  };

  if (loading && !data) {
    return <div className="empty" role="status"><HvIcon name="clock" />Loading payroll…</div>;
  }
  if (err || !data || !compForm) {
    return (
      <div className="info" role="alert">
        <HvIcon name="alert" />
        {err ?? "Could not load payroll."}
      </div>
    );
  }

  const p = compForm;
  const catalog = [...new Set([...data.benefitCatalog, ...data.payroll.benefits])];

  return (
    <>
      <div className="info"><HvIcon name="wallet" />Recorded compensation in INR. These details do not represent an approved payroll run or a payment.</div>
      <ProfileSummaryCard emp={header} basic={basic} onEdit={onEditPersonalDetails} emptyText="Not provided" />

      <section className="card">
        <div className="ch">
          <h3>Compensation</h3>
          <div className="r">
            {compEdit ? (
              <SaveCancel saving={saving} onCancel={cancelCompensation} onSave={() => void saveCompensation()} />
            ) : (
              <EditButton disabled={benEdit || saving} onEdit={() => setCompEdit(true)} label="Edit compensation" />
            )}
          </div>
        </div>
        <div className="form three">
          {compEdit ? (
            <>
              <div className="f">
                <label>Pay Frequency</label>
                <input
                  className="input"
                  type="text"
                  aria-label="Pay Frequency"
                  value={p.payFrequency}
                  onChange={(e) => setCompForm((prev) => (prev ? { ...prev, payFrequency: e.target.value } : prev))}
                />
              </div>
              <div className="f">
                <label>Gross Salary (₹)</label>
                <input
                  className="input"
                  type="number"
                  aria-label="Gross Salary (₹)"
                  value={p.grossSalary ?? ""}
                  min="0"
                  step="0.01"
                  onChange={(e) => {
                    const amount = e.target.value === "" ? null : Number(e.target.value);
                    setCompForm(prev => prev ? { ...prev, grossSalary: amount } : prev);
                  }}
                />
              </div>
              <div className="f">
                <label>Deductions (₹)</label>
                <input
                  className="input"
                  type="number"
                  aria-label="Deductions (₹)"
                  value={p.deductionsAmount ?? ""}
                  min="0"
                  step="0.01"
                  onChange={(e) => {
                    const amount = e.target.value === "" ? null : Number(e.target.value);
                    setCompForm(prev => prev ? { ...prev, deductionsAmount: amount } : prev);
                  }}
                />
              </div>
              <div className="f full">
                <label>Deductions (description)</label>
                <input
                  className="input"
                  type="text"
                  aria-label="Deductions (description)"
                  value={p.deductionsDescription}
                  onChange={(e) =>
                    setCompForm((prev) => (prev ? { ...prev, deductionsDescription: e.target.value } : prev))
                  }
                />
              </div>
              <div className="f">
                <label>Net Pay (₹)</label>
                <input
                  className="input"
                  type="number"
                  aria-label="Net Pay (₹)"
                  value={p.netPay ?? ""}
                  min="0"
                  step="0.01"
                  onChange={(e) => {
                    const amount = e.target.value === "" ? null : Number(e.target.value);
                    setCompForm(prev => prev ? { ...prev, netPay: amount } : prev);
                  }}
                />
              </div>
              <div className="f">
                <label>Tax Regime</label>
                <input
                  className="input"
                  type="text"
                  aria-label="Tax Regime"
                  value={p.taxRegime}
                  onChange={(e) => setCompForm((prev) => (prev ? { ...prev, taxRegime: e.target.value } : prev))}
                />
              </div>
              <div className="f">
                <label>Bank Account (masked display)</label>
                <input
                  className="input"
                  type="text"
                  aria-label="Bank Account (masked display)"
                  value={p.bankAccountMasked}
                  onChange={(e) =>
                    setCompForm((prev) => (prev ? { ...prev, bankAccountMasked: e.target.value } : prev))
                  }
                />
              </div>
            </>
          ) : (
            <>
              <StaticField label="Pay Frequency" value={p.payFrequency} />
              <StaticField label="Gross Salary" value={formatInr(p.grossSalary)} />
              <StaticField
                label="Deductions"
                value={[formatInr(p.deductionsAmount), p.deductionsDescription].filter(Boolean).join(" - ")}
              />
              <StaticField label="Net Pay" value={formatInr(p.netPay)} />
              <StaticField label="Tax Regime" value={p.taxRegime} />
              <StaticField label="Bank Account" value={p.bankAccountMasked} />
            </>
          )}
        </div>
      </section>

      <section className="card">
        <div className="ch">
          <h3>Benefits</h3>
          <div className="r">
            {benEdit ? (
              <SaveCancel saving={saving} onCancel={cancelBenefits} onSave={() => void saveBenefits()} />
            ) : (
              <EditButton disabled={compEdit || saving} onEdit={() => setBenEdit(true)} label="Edit benefits" />
            )}
          </div>
        </div>
        {!benEdit && p.benefits.length === 0 && <div className="empty"><HvIcon name="shield" />No benefits recorded.</div>}
        {(benEdit ? catalog.length > 0 : p.benefits.length > 0) && (
          <ul className={pm.bens}>
            {benEdit
              ? catalog.map((name) => {
                  const on = benSel.has(name);
                  return (
                    <li key={name} className={pm.ben}>
                      <label>
                        <input
                          type="checkbox"
                          className="chk"
                          checked={on}
                          onChange={() => {
                            setBenSel((prev) => {
                              const n = new Set(prev);
                              if (n.has(name)) n.delete(name);
                              else n.add(name);
                              return n;
                            });
                          }}
                        />
                        {name}
                      </label>
                    </li>
                  );
                })
              : p.benefits.map((name) => (
                  <li key={name} className={pm.ben}>
                    <span>{name}</span>
                    <span className={pm.ok}><HvIcon name="check" /></span>
                  </li>
                ))}
          </ul>
        )}
      </section>
    </>
  );
}
