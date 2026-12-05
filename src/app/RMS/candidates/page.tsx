'use client'

// Candidates by job opening. Markup and classes follow the approved prototype (new screens/candidates.html);
// the data feed, search keys, column picker (CandidatesEdit) and row navigation are unchanged.
import PrivateLayout from '@/components/Layout/PrivateLayout'
import { CandidatesEdit } from '@/constants/SelectionData'
import { useGetJobCandidatesQuery } from '@/redux/services/candidatesApi'
import { HvIcon } from '@/features/hv/HvIcon'
import { Avatar } from '@/features/hv/primitives'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import React, { useState, type ReactNode } from 'react'

type Row = Record<string, unknown> & { id?: number | string }
type Column = { name: string; label: string; isChecked?: boolean }

const CELLS: Record<string, (row: Row) => ReactNode> = {
  jobId: row => <b>{String(row.jobId ?? '—')}</b>,
  jobTitle: row => <b>{String(row.jobTitle ?? '—')}</b>,
  noOfApp: row => <span className="chip">{`${row.noOfApp ?? 0} Applications`}</span>,
  location: row => row.location ? <span className="who"><HvIcon name="pin" />{String(row.location)}</span> : '—',
  recruiter: row => row.recruiter ? <div className="who"><Avatar name={String(row.recruiter)} size="xs" />{String(row.recruiter)}</div> : '—',
}

function Page() {
  const router = useRouter()
  const [search, setSearch] = useState('');
  const [isModel, setIsModel] = useState(false);
  const [titleCol, setTitleCol] = useState<Column[]>([])
  const [draft, setDraft] = useState<Column[]>(CandidatesEdit as Column[])
  const { data, isLoading } = useGetJobCandidatesQuery()

  const columns = (titleCol.length > 0 ? titleCol : (CandidatesEdit as Column[])).filter(col => col.isChecked && CELLS[col.name])
  const rows: Row[] = (data?.data ?? []).filter((row: Row) => ['jobId', 'jobTitle', 'location', 'recruiter', 'companyName'].some(key => String(row[key] ?? '').toLowerCase().includes(search.trim().toLowerCase())))

  return (
    <PrivateLayout>
      <div className="hv" data-page="candidates">
        <div className="ph"><div><h1 data-ui="title">Candidates</h1><p>Review applications across your job openings.</p></div></div>

        <section className="card flush">
          <div className="toolbar">
            <div className="in-ico"><HvIcon name="search" /><input className="input" aria-label="Search" placeholder="Search" value={search} onChange={e => setSearch(e.target.value)} style={{ width: 260 }} /></div>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 10 }}>
              <button type="button" className="btn" onClick={() => setIsModel(!isModel)}><HvIcon name="settings2" />Edit Columns</button>
              <Link className="btn primary" href="/RMS/candidates/create"><HvIcon name="plus" />New Candidate</Link>
            </div>
          </div>
          <div className="tw">
            <table data-ui="table">
              <thead><tr>{columns.map(col => <th key={col.name}>{col.label}</th>)}</tr></thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={Math.max(1, columns.length)}><div className="empty"><HvIcon name="clock" />Loading candidates…</div></td></tr>
                ) : rows.length > 0 ? rows.map((row, index) => (
                  <tr key={String(row.id ?? index)} style={{ cursor: 'pointer' }} onClick={() => router.push(`/candidates/${row.id}`)}>
                    {columns.map(col => <td key={col.name}>{CELLS[col.name]!(row)}</td>)}
                  </tr>
                )) : (
                  <tr><td colSpan={Math.max(1, columns.length)}><div className="empty"><HvIcon name="users" />No data available</div></td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {isModel && <>
          <div className="scrim open" onClick={() => setIsModel(false)} />
          <div className="modal open" role="dialog" aria-modal="true" aria-label="Edit Columns View" style={{ width: 'min(420px,calc(100vw - 24px))' }}>
            <div className="dh"><span className="sq"><HvIcon name="settings2" /></span><h3>Edit Columns View</h3><button type="button" className="ibtn x" aria-label="Close" onClick={() => setIsModel(false)}><HvIcon name="x" /></button></div>
            <div className="db">
              <div className="list">
                {draft.map(col => (
                  <label key={col.name} className="li" style={{ cursor: 'pointer' }}>
                    <input data-ui="field" type="checkbox" className="chk" checked={!!col.isChecked} onChange={() => setDraft(prev => prev.map(item => item.name === col.name ? { ...item, isChecked: !item.isChecked } : item))} />
                    <div className="t"><b>{col.label}</b></div>
                  </label>
                ))}
              </div>
            </div>
            <div className="df">
              <button type="button" className="btn" onClick={() => setIsModel(false)}>Close</button>
              <button type="button" className="btn primary" onClick={() => { setTitleCol(draft); setIsModel(!isModel) }}>Save</button>
            </div>
          </div>
        </>}
      </div>
    </PrivateLayout>
  )
}

export default Page
