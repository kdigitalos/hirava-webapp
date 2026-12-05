'use client';
import React, { useState } from 'react';
import { useGetUpcommingInterviewsQuery } from '@/redux/services/dashboardApi';
import PeriodSelect from '../rms-hv/PeriodSelect';
import { HvIcon } from '@/features/hv/HvIcon';
import { Avatar } from '@/features/hv/primitives';
import moment from 'moment';
import Loader from '../Loader';

const interviews = [
    { name: 'Bhavan', role: 'UX Designer', time: 'Today at 10:00 AM', level: 'L3', color: 'bg-blue-600', interviewer: 'Ramesh' },
    { name: 'Wilson', role: 'Product Manager', time: 'Today at 2:30 PM', level: 'L2', color: 'bg-indigo-500', interviewer: 'Kiran' },
    { name: 'Praveen', role: 'Data Scientist', time: 'Tomorrow at 9:00 AM', level: 'L4', color: 'bg-red-500', interviewer: 'Surya' },
];

const dateRangeOptions = [
    { label: "Today", value: "day" },
    { label: "Weekly", value: "week" },
    { label: "Monthly", value: "month" },
]



const formatDateTime = (date: string | Date, time: string | Date): string => {
    const inputDate = moment.utc(date);
    const inputTime = moment.utc(time);
    const today = moment.utc()

    return (inputDate.isSame(today, 'day') ? "Today" : inputDate.format('DD MMM')) + " " + inputTime.format('hh:mm A');
}


const UpcomingInterviews = () => {
    const [selectedPeriod, setSelectedPeriod] = useState<string>("day")
    const { data, isLoading, isFetching, refetch } = useGetUpcommingInterviewsQuery(selectedPeriod)

    const handlePeriodChange = (newPeriod: string) => {
        if (newPeriod === selectedPeriod) {
            return // Same period selected, do nothing
        }
        setSelectedPeriod(newPeriod)
    }

    return (
        <section className="card" style={{ position: "relative" }}>
            <Loader isLoading={isLoading || isFetching} inline={true} />
            <div className="ch">
                <h3>Upcoming Interviews</h3>
                <div className="r"><PeriodSelect label="Time Period" options={dateRangeOptions} value={selectedPeriod} onChange={handlePeriodChange} /></div>
            </div>
            {!isLoading && !isFetching && !data?.data?.length ? <div className="empty"><HvIcon name="cal" />No upcoming interviews in this period.</div> :
                <div style={{ maxHeight: 300, overflow: "auto" }}>
                    {data?.data?.map((i: any, idx: number) => (
                        <div key={idx} className="iv">
                            <Avatar name={i?.candidateName || "?"} />
                            <div className="t">
                                <b>{i?.candidateName}</b>
                                <small>{i?.jobTitle}</small>
                                <small><HvIcon name="clock" />{formatDateTime(i?.interviewDate, i?.interviewTime)}</small>
                            </div>
                            <div className="side">
                                {i?.level && <span className="lvl">{i?.level}</span>}
                                <span><HvIcon name="users" />{i?.panelMembers}</span>
                            </div>
                        </div>
                    ))}
                </div>}
        </section>
    );
};

export default UpcomingInterviews;
