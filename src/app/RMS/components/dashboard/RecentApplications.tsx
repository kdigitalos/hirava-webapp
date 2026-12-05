'use client';

import { useGetCandidateRecentQuery } from '@/redux/services/dashboardApi';
import React, { useState } from 'react';
import PeriodSelect from '../rms-hv/PeriodSelect';
import { HvIcon } from '@/features/hv/HvIcon';
import { Avatar } from '@/features/hv/primitives';
import moment from 'moment';

const applications = [
    { name: 'Arjun', role: 'DevOps', status: 'New', time: '2 hours ago' },
    { name: 'Kalyan', role: 'Product Designer', status: 'Active Hiring', time: '4 hours ago' },
    { name: 'Praveen', role: 'Azure', status: 'Interviews', time: '6 hours ago' },
];

const dateRangeOptions = [
    { label: "Weekly", value: "week" },
    { label: "Monthly", value: "month" },
    { label: "Yearly", value: "year" },
]


const formatDateTime = (dateTime: string | Date): string => {
    const inputDate = moment(dateTime);
    const today = moment();

    if (inputDate.isSame(today, 'day')) {
        // If date is today, only show time (e.g., 02:45 PM)
        return inputDate.format('hh:mm A');
    } else {
        // If not today, show date and time (e.g., 28 Jul, 02:45 PM)
        return inputDate.format('DD MMM, hh:mm A');
    }
}

// Status colours follow the prototype chips.
const statusChip = (status: string) => {
    const s = status.toLowerCase();
    if (["shortlisted", "selected", "hired", "offered"].includes(s)) return "chip green";
    if (["rejected", "withdrawn"].includes(s)) return "chip red";
    if (["on hold", "hold"].includes(s)) return "chip amber";
    if (s === "unassessed") return "chip grey";
    return "chip";
}

const RecentApplications = () => {
    const [selectedPeriod, setSelectedPeriod] = useState<string>("week")
    const { data, isLoading, isFetching, refetch } = useGetCandidateRecentQuery(selectedPeriod)
    console.log("🚀 ~ RecentApplications ~ data:", data)


    const handlePeriodChange = (newPeriod: string) => {
        if (newPeriod === selectedPeriod) {
            return // Same period selected, do nothing
        }
        setSelectedPeriod(newPeriod)
    }
    return (
        <section className="card">
            <div className="ch">
                <h3>Recent Applications</h3>
                <div className="r"><PeriodSelect label="Time Period" options={dateRangeOptions} value={selectedPeriod} onChange={handlePeriodChange} /></div>
            </div>
            {!isLoading && !isFetching && !data?.data?.length ? <div className="empty"><HvIcon name="users" />No applications in this period.</div> :
                <div className="list" style={{ maxHeight: 300, overflow: "auto" }}>
                    {data?.data?.map((app: any, i: number) => (
                        <div key={i} className="li">
                            <Avatar name={app?.candidateName || "?"} size="xs" />
                            <div className="t"><b>{app?.candidateName}</b><small>{app?.jobTitle}</small></div>
                            <div className="m">{app?.status && <span className={statusChip(app.status)}>{app?.status}</span>}<br />{formatDateTime(app?.createdAt)}</div>
                        </div>
                    ))}
                </div>}
        </section>
    );
};

export default RecentApplications;
