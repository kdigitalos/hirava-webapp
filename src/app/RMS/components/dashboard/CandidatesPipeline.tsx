"use client"
import type React from "react"
import { useState } from "react"
import PeriodSelect from "../rms-hv/PeriodSelect"
import { Bar } from "@/features/hv/primitives"
import { useGetCandidatesPipelineQuery } from "@/redux/services/dashboardApi"
import Loader from "../Loader"

const dateRangeOptions = [
  { label: "Weekly", value: "week" },
  { label: "Monthly", value: "month" },
  { label: "Yearly", value: "year" },
]

const CandidatesPipeline: React.FC = () => {
  const [selectedPeriod, setSelectedPeriod] = useState<string>("week") // Default to today

  const {
    data,
    isLoading,
    refetch,
  } = useGetCandidatesPipelineQuery(selectedPeriod)

  const chatrData = [
    { label: "Shortlisted" },
    { label: "Interviewed" },
    { label: "Selected" },
    { label: "Unassessed" },
    { label: "Rejected" },
  ]

  const finelChartData = chatrData?.map((item) => {
    const value = data?.data?.find((i: any) => i?.status === item?.label)
    return { ...item, value: parseInt(value?.count || 0) }
  })


  const handlePeriodChange = (newPeriod: string) => {
    if (newPeriod === selectedPeriod) {
      return // Same period selected, do nothing
    }
    setSelectedPeriod(newPeriod)
  }


  const max = Math.max(1, ...finelChartData.map((d) => d.value))

  return (
    // Grows to the height of the right-hand column; the bars fill the extra height.
    <section className="card grow" style={{ position: "relative" }}>
      <Loader isLoading={isLoading} inline={true} />
      <div className="ch">
        <h3>Candidates Pipeline</h3>
        <div className="r"><PeriodSelect label="Time Period" options={dateRangeOptions} value={selectedPeriod} onChange={handlePeriodChange} /></div>
      </div>
      <div className="bars" style={{ flex: 1, minHeight: 180, height: "auto" }}>
        {finelChartData.map((d) => (
          <div key={d.label} className="bc">
            <b style={{ fontSize: 12 }}>{d.value}</b>
            <Bar percent={(d.value / max) * 85} title={`${d.label} - ${d.value}`} style={d.label === "Rejected" ? { background: "linear-gradient(180deg,#fda29b,#f97066)" } : undefined} />
            <small>{d.label}</small>
          </div>
        ))}
      </div>
    </section>
  )
}

export default CandidatesPipeline
