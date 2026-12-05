"use client";

import { useEffect, useState } from "react";

type Contact = { name: string; relation: string; phone: string };

function Field({ id, label, value }: { id: string; label: string; value: string }) {
  return (
    <div className="f">
      <label htmlFor={id}>{label}</label>
      <input id={id} readOnly value={value} className="input" style={{ cursor: "default", background: "#faf9fd" }} />
    </div>
  );
}

/** The signed-in employee's emergency contact as stored in their profile ("Not provided" when empty). */
export function EmergencyContactFields() {
  const [contact, setContact] = useState<Contact | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/my-profile", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((data: { profile?: { emergencyName?: string | null; emergencyRelationship?: string | null; emergencyPhone?: string | null } }) => {
        if (!active) return;
        const p = data.profile ?? {};
        const show = (value?: string | null) => (value && value.trim() ? value : "Not provided");
        setContact({ name: show(p.emergencyName), relation: show(p.emergencyRelationship), phone: show(p.emergencyPhone) });
      })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, []);

  if (error) return <div className="empty">Your profile could not be loaded. Open My profile to check your emergency contact.</div>;
  const loading = contact === null;
  return (
    <div className="form three">
      <Field id="task-emergency-name" label="Contact Name" value={loading ? "Loading…" : contact.name} />
      <Field id="task-emergency-relation" label="Relation" value={loading ? "Loading…" : contact.relation} />
      <Field id="task-emergency-phone" label="Contact Phone" value={loading ? "Loading…" : contact.phone} />
    </div>
  );
}
