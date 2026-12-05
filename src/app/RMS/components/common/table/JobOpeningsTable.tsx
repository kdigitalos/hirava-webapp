"use client"

import type { JobOpening } from "@/types/tableTypes"
import type React from "react"
import Badge from "./Badge"
import Location from "./Location"
import DynamicTable from "./DynamicTable"
import { useRouter } from "next/navigation"
import Budget from "./Budget"
import { HiringDue } from "./HiringDue"
import { JobOpeningsEdit } from "@/constants/SelectionData"

interface JobOpeningsTableProps {
  data: JobOpening[]
  isLoading?: boolean,
  jobFilterCol?: any
}

const JobOpeningsTable: React.FC<JobOpeningsTableProps> = ({ data, isLoading = false, jobFilterCol = [] }) => {
  const router = useRouter()
  const columns = [
    { key: "id", header: "JOB ID", width: "8%" },
    { key: "jobTitle", header: "JOB TITLE", width: "15%" },
    {
      key: "companyName",
      header: "COMPANY NAME",
      width: "15%",
      render: (value: string) => (
        <div className="flex items-center gap-2">
          <span className="text-gray-700">{value || "-"}</span>
        </div>
      ),
    },
    {
      key: "openings",
      header: "NO.OF.OPENINGS",
      width: "12%",
      render: (value: number) => {
        return value ? <Badge
          value={value > 0 ? `${value} openings	` : "-"}
          color={value > 0 ? "bg-[#E0E7FF] text-[#4F46E5]" : "bg-gray-100 text-gray-500"
          }
        /> : <div className="flex items-center gap-2">
          <span className="text-2xl text-gray-500">-</span>
        </div>
      }

    },
    {
      key: "location",
      header: "LOCATION",
      width: "12%",
      render: (value: string) => <Location location={value} />,
    },
    {
      key: "budget",
      header: "BUDGET",
      width: "10%",
      render: (value: number) => <Budget value={value} />,
    },
    {
      key: "recruiter",
      header: "RECRUITER",
      width: "15%",
      render: (value: string) => (
        <div className="flex items-center gap-2">
          <span className="text-gray-700">{value || "-"}</span>
        </div>
      ),
    },
    {
      key: "jobType",
      header: "Job Type",
      width: "8%",
      render: (value: string) => (
        <div className="flex items-center gap-2">
          <span className="text-gray-700">{value || "-"}</span>
        </div>
      ),
    },
    {
      key: "workMode",
      header: "Work Mode",
      width: "8%",
      render: (value: string) => (
        <div className="flex items-center gap-2">
          <span className="text-gray-700">{value || "-"}</span>
        </div>
      ),
    },
    {
      key: "jobLink",
      header: "JOB LINK'S",
      width: "10%",
      render: (value: string) =>
        value ? (
          <a
            href={value}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 underline"
            onClick={(e) => e.stopPropagation()}
          >
            View Link
          </a>
        ) : (
          <span className="text-gray-500">-</span>
        ),
    },
    {
      key: "hiringDueIn",
      header: "HIRING DUE IN",
      width: "10%",
      render: (value: string) => <HiringDue days={value} />,
    },
    {
      key: "status",
      header: "JOB STATUS",
      width: "8%",
      render: (value: "Upcoming" | "Ongoing" | "On hold" | "Completed") => <Badge value={value} status={value} />,
    },
  ]


  const updateColums = columns.filter((col) => {
    const isChecked = (jobFilterCol?.length > 0 ? jobFilterCol : JobOpeningsEdit)?.filter((item: any) => item.name === col.key)[0]?.isChecked
    return isChecked
  })

  const handleRowClick = (row: any) => {
    // Use originalId for navigation if available, otherwise use the formatted id
    const rowId = row?.originalId || row.id?.replace("#", "")
    router.push(`/job-openings/${rowId}`)
  }

  return (
    <DynamicTable
      columns={updateColums}
      data={data}
      headerClassName="bg-[var(--ac-end,#6366f1)] text-white text-nowrap"
      cellClassName="px-5 py-5"
      onRowClick={handleRowClick}
      uniqueIdField="id"
      isLoading={isLoading}
    />
  )
}

export default JobOpeningsTable
