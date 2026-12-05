'use client';

import { useGetJobOpeningsActiveQuery } from '@/redux/services/dashboardApi';
import React, { useState } from 'react';
import PeriodSelect from '../rms-hv/PeriodSelect';
import { HvIcon } from '@/features/hv/HvIcon';

const postings = [
    { title: 'React Developer', type: 'Technical', status: 'Active Hiring', apps: 156 },
    { title: 'Data Scientist', type: 'Behavioral', status: 'Active Hiring', apps: 67 },
    { title: 'Data Scientist', type: 'Behavioral', status: 'Interviews', apps: 89 },
];

const dateRangeOptions = [
    { label: "Weekly", value: "week" },
    { label: "Monthly", value: "month" },
    { label: "Yearly", value: "year" },
]


const ActiveJobPostings = () => {
    const [selectedPeriod, setSelectedPeriod] = useState<string>("week")
    const { data, isLoading, isFetching, refetch } = useGetJobOpeningsActiveQuery(selectedPeriod)
    console.log("🚀 ~ ActiveJobPostings ~ data:", data)


    const handlePeriodChange = (newPeriod: string) => {
        if (newPeriod === selectedPeriod) {
            return // Same period selected, do nothing
        }
        setSelectedPeriod(newPeriod)
    }

    return (
        <section className="card">
            <div className="ch">
                <h3>Active Job Postings</h3>
                <div className="r"><PeriodSelect label="Time Period" options={dateRangeOptions} value={selectedPeriod} onChange={handlePeriodChange} /></div>
            </div>
            {isLoading || isFetching ? <div className="empty"><HvIcon name="clock" />Loading job postings…</div>
                : !data?.data?.length ? <div className="empty"><HvIcon name="brief" />No active job postings in this period.</div>
                : <div className="jp">
                    {data.data.map((job: any, i: number) => (
                        <div key={i}>
                            <b>{job?.jobTitle}</b>
                            <small>{job?.hiringFlow}</small>
                            <div className="ft"><span className="chip green dot">Active Hiring</span><span>{job?.applicationCount || 0} applications</span></div>
                        </div>
                    ))}
                </div>}
        </section>
    );
};

export default ActiveJobPostings;
