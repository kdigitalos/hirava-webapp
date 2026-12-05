"use client"
// One job's interviews. Markup follows the approved prototype (new screens/interview-job.html); queries and row links unchanged.
import InterviewsDetailTable from '@/components/common/table/InterviewsDetailTable'
import InterviewsStatus from '@/components/interviews/InterviewsStatus'
import PrivateLayout from '@/components/Layout/PrivateLayout'
import { useGetInterviewsByJobIdQuery, useGetLevelCountsByJobIdQuery } from '@/redux/services/interviewApi'
import { HvIcon } from '@/features/hv/HvIcon'
import { useParams } from 'next/navigation'
import React from 'react'

const page = () => {
    const params = useParams()
    const details = params.details
    const { data, isLoading } = useGetInterviewsByJobIdQuery(details as string);
    const { data: level } = useGetLevelCountsByJobIdQuery(details as string);
    return (
        <PrivateLayout>
            <div className="hv" data-page="interviews">
                <InterviewsStatus title={level?.jobTitle} level={level?.levelCounts} rounds={level?.interviewRounds} />
                <section className="card flush">
                    <div className="toolbar">
                        <div className="in-ico"><HvIcon name="search" /><input className="input" placeholder="Search" aria-label="Search" style={{ width: 260, maxWidth: "100%" }} onChange={(e) => console.log('Search:', e.target.value)} /></div>
                    </div>
                    <InterviewsDetailTable data={data?.data} route={details} isLoading={isLoading} title={level?.jobTitle} />
                </section>
            </div>
        </PrivateLayout>
    )
}

export default page
