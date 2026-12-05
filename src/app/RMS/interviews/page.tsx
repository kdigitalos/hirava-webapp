'use client'

// Interviews list. Markup follows the approved prototype (new screens/interviews.html);
// the query, search, filters panel, column chooser and "New Interview" link are unchanged.
import HiringFlowTable from '@/components/common/table/HiringFlowTable'
import Interviews from '@/components/editColumns/Interviews'
import JobFilterPanel from '@/components/common/filter/JobFilterPanel'
import PrivateLayout from '@/components/Layout/PrivateLayout'
import { useGetInterviewsQuery } from '@/redux/services/interviewApi'
import { HvIcon } from '@/features/hv/HvIcon'
import { useRouter } from 'next/navigation'
import React, { useState } from 'react'
import styles from './interviews.module.css'

function Page() {
  const router = useRouter()
  const [search, setSearch] = useState('');
  const [isModel, setIsModel] = useState(false);
  const [titleCol, setTitleCol] = useState<object>([])
  const { data, isLoading } = useGetInterviewsQuery()

  return (
    <PrivateLayout>
      <div className="hv" data-page="interviews">
        <div className="ph"><div><h1>Interviews</h1><p>Manage interview rounds, panel feedback and scheduling.</p></div></div>

        <details className="flt">
          <summary><HvIcon name="filter" />Filters</summary>
          <div className={styles.fltBody}><JobFilterPanel /></div>
        </details>

        <section className="card flush">
          <div className="toolbar">
            <div className="in-ico"><HvIcon name="search" /><input className="input" placeholder="Search" aria-label="Search interviews" style={{ width: 260, maxWidth: "100%" }} onChange={(e) => setSearch(e.target.value)} /></div>
            <div style={{ marginLeft: "auto", display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button type="button" className="btn" onClick={() => setIsModel(!isModel)}><HvIcon name="settings2" />Edit Columns</button>
              <button type="button" className="btn primary" onClick={() => router.push("/RMS/interviews/create")}><HvIcon name="plus" />New Interview</button>
            </div>
          </div>
          <HiringFlowTable data={data?.data?.filter((row: Record<string, unknown>) => ['jobId', 'jobTitle', 'location', 'recruiter', 'companyName'].some(key => String(row[key] ?? '').toLowerCase().includes(search.trim().toLowerCase())))} isLoading={isLoading} titleCol={titleCol} />
        </section>

        <Interviews isModel={isModel} setIsModel={setIsModel} setTitleCol={setTitleCol} />
      </div>
    </PrivateLayout>
  )
}

export default Page
