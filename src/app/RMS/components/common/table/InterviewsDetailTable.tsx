import React from 'react';
import { useRouter } from 'next/navigation';
import { InterviewsDetail } from '@/types/tableTypes';
import moment from 'moment';
import { HvIcon } from '@/features/hv/HvIcon';
import { Avatar } from '@/features/hv/primitives';

interface JobApplicationsTableProps {
  data: InterviewsDetail[];
  isLoading?: boolean;
  route?: string | string[] | undefined;
  title?: string;
}

// One job's interviews in the prototype table style (new screens/interview-job.html). Same columns and row link.
const InterviewsDetailTable: React.FC<JobApplicationsTableProps> = ({ data, isLoading = false, route, title }) => {
  const router = useRouter();
  const headers = ['Candidate Name', 'Interview Date', 'Panel Members', 'Meeting Platform'];

  const handleRowClick = (row: InterviewsDetail) => {
    const rowId = row?.id;
    router.push(`${route}/${rowId}?interviewTitle=${title}`);
  };

  return (
    <div className="tw">
      <table>
        <thead><tr>{headers.map(h => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>
          {isLoading ? Array.from({ length: 5 }).map((_, r) => (
            <tr key={r}>{headers.map(h => <td key={h}><span className="skel" style={{ display: "block", height: 12, width: "70%" }} /></td>)}</tr>
          )) : data?.length > 0 ? data.map((row: any, index) => (
            <tr key={row?.id ?? index} onClick={() => handleRowClick(row)} style={{ cursor: "pointer" }}>
              <td><div className="who">{row.candidateName ? <Avatar name={row.candidateName} /> : null}<b>{row.candidateName ? row.candidateName : "-"}</b></div></td>
              <td>{row.interviewDate ? moment(row.interviewDate).format('DD-MM-YYYY') : "-"}</td>
              <td>{row.panelMembers}</td>
              <td>{row.meetingPlatform ? <span className="tag">{row.meetingPlatform}</span> : null}</td>
            </tr>
          )) : (
            <tr><td colSpan={headers.length}><div className="empty"><HvIcon name="cal" />No data available</div></td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default InterviewsDetailTable;
