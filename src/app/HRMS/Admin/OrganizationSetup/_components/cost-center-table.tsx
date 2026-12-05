import type { CostCenterRow } from "./mock-data";

export function CostCenterTable({ rows }: { rows: CostCenterRow[] }) {
  return (
    <section className="card flush s6">
      <div className="ch">
        <h3>Cost Center Allocation</h3>
        <p>Employee distribution by cost center</p>
      </div>
      <div className="tw" style={{ marginTop: 14 }}>
        <table>
          <thead>
            <tr>
              <th>Cost Center</th>
              <th style={{ textAlign: "right" }}>Employees</th>
              <th style={{ textAlign: "right" }}>% Allocation</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name}>
                <td><b style={{ fontWeight: 600 }}>{row.name}</b></td>
                <td style={{ textAlign: "right" }}>{row.employees}</td>
                <td style={{ textAlign: "right" }}><span className="chip">{row.allocation}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
