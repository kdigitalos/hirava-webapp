"use client"

import React from "react"
import StatusRing from "./rms-hv/StatusRing"
import { useGetCandidatesPipelineQuery } from "@/redux/services/dashboardApi"


const BarChart = () => {
  const { data, isLoading, isError } = useGetCandidatesPipelineQuery("year")

  const categories = [
    { name: "Hired", keys: ["Hired", "Selected"], color: "var(--ac,#7c3aed)" },
    { name: "Rejected", keys: ["Rejected"], color: "#f97066" },
    { name: "Offer", keys: ["Offer", "Offered"], color: "var(--ac-end,#5164f3)" },
    { name: "Interview", keys: ["Interview", "Interviewed", "Shortlisted"], color: "var(--ac-light,#a78bfa)" },
    { name: "Withdraw", keys: ["Withdraw", "Withdrawn"], color: "#cbd5e1" },
  ]

  const chartData = categories.map((cat) => {
    let count = 0
    if (data?.data && Array.isArray(data.data)) {
      data.data.forEach((item: any) => {
        if (cat.keys.some((k) => k.toLowerCase() === item?.status?.toLowerCase() || k.toLowerCase() === item?.label?.toLowerCase())) {
          count += parseInt(item?.count || item?.value || 0, 10)
        }
      })
    }
    return { name: cat.name, value: count, color: cat.color }
  })

  return <StatusRing data={chartData} loading={isLoading} error={isError} unit="candidates" />
}

export default BarChart
