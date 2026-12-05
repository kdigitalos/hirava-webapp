import { useRouter } from 'next/navigation';
import React from 'react';
import { InterviewFlow } from '@/types/tableTypes';
import { InterviewsEdit } from '@/constants/SelectionData';
import { HvIcon } from '@/features/hv/HvIcon';

interface HiringFlowTableProps {
  data: InterviewFlow[];
  isLoading?: boolean;
  titleCol?: any
}

// Interviews list table in the prototype's `tw` table style (new screens/interviews.html).
// Same columns, column chooser, row click and loading / empty states as before.
const HiringFlowTable: React.FC<HiringFlowTableProps> = ({ data, isLoading = false, titleCol }) => {
  const router = useRouter();

  type Row = InterviewFlow & Record<string, unknown>;
  const columns: { key: string; header: string; render?: (row: Row) => React.ReactNode }[] = [
    { key: 'jobId', header: 'Job ID', render: (row) => <b>{String(row.jobId ?? '')}</b> },
    { key: 'companyName', header: 'Company Name', render: (row) => String(row.companyName || "-") },
    { key: 'jobTitle', header: 'Job Title', render: (row) => <b>{String(row.jobTitle ?? '')}</b> },
    { key: 'noOfInterviewApp', header: 'Number of Applicants', render: (row) => <span className="chip">{`${String(row.noOfInterviewApp)} Applications`}</span> },
    {
      key: 'hiringFlow', header: 'Hiring Flow', render: (row) => {
        const levels = ["L1", "L2", "L3", "L4"].filter(l => String(row.hiringFlow ?? "").includes(l));
        return row.hiringFlow
          ? <div className="flow">{levels.map((l, i) => <React.Fragment key={l}>{i > 0 && "–"}<span>{l}</span></React.Fragment>)}</div>
          : <span style={{ color: "var(--muted)" }}>-</span>;
      }
    },
  ];

  const updateColums = columns.filter((col) => {
    const isChecked = (titleCol?.length > 0 ? titleCol : InterviewsEdit)?.filter((item: any) => item.name === col.key)[0]?.isChecked
    return isChecked
  })

  const handleRowClick = (row: InterviewFlow) => {
    const rowId = row?.id;
    router.push(`/interviews/${rowId}`);
  };

  return (
    <div className="tw">
      <table>
        <thead><tr>{updateColums.map(col => <th key={col.key}>{col.header}</th>)}</tr></thead>
        <tbody>
          {isLoading ? Array.from({ length: 5 }).map((_, r) => (
            <tr key={r}>{updateColums.map(col => <td key={col.key}><span className="skel" style={{ display: "block", height: 12, width: "70%" }} /></td>)}</tr>
          )) : data?.length > 0 ? data.map((row, index) => (
            <tr key={row?.id ?? index} onClick={() => handleRowClick(row)} style={{ cursor: "pointer" }}>
              {updateColums.map(col => <td key={col.key}>{col.render ? col.render(row as Row) : String((row as Row)[col.key] ?? '')}</td>)}
            </tr>
          )) : (
            <tr><td colSpan={Math.max(1, updateColums.length)}><div className="empty"><HvIcon name="cal" />No data available</div></td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default HiringFlowTable;
