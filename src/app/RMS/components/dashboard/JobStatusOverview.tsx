'use client';
import React, { useState } from 'react';
import StatusRing from "../rms-hv/StatusRing";
import PeriodSelect from "../rms-hv/PeriodSelect";

import { useGetJobStatusQuery } from '@/redux/services/dashboardApi';

const dateRangeOptions = [
    { label: "Weekly", value: "week" },
    { label: "Monthly", value: "month" },
    { label: "Yearly", value: "year" },
]

const JobStatusOverview: React.FC = () => {
    const [selectedPeriod, setSelectedPeriod] = useState<string>("week")
    const { data, isLoading, isFetching, isError } = useGetJobStatusQuery(selectedPeriod, { skip: !selectedPeriod })

    const chartData = [
        { name: 'Upcoming', color: 'var(--ac-lighter,#c4b5fd)' },
        { name: 'Ongoing', color: 'var(--ac,#7c3aed)' },
        { name: 'On hold', color: '#fbbf24' },
        { name: 'Completed', color: 'var(--ac-end,#5164f3)' },
    ];

    const finelChartData = chartData?.map((item) => {
        const value = data?.data?.find((i: any) => i?.name === item?.name)
        return { ...item, value: parseInt(value?.count || 0) }
    })

    const handlePeriodChange = (newPeriod: string) => {
        setSelectedPeriod(newPeriod)
    }

    return (
        <section className="card s4">
            <div className="ch">
                <h3>Job Status Overview</h3>
                <div className="r"><PeriodSelect label="Time Period" options={dateRangeOptions} value={selectedPeriod} onChange={handlePeriodChange} /></div>
            </div>
            <StatusRing data={finelChartData} loading={isLoading || isFetching} error={isError} unit="jobs" />
        </section>
    );
};

export default JobStatusOverview;