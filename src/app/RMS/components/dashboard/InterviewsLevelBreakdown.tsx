"use client"
import type React from "react"
import { useState } from "react"
import PeriodSelect from "../rms-hv/PeriodSelect"
import { Bar } from "@/features/hv/primitives"
import { useGetLevelCountsByJobPriorityQuery } from "@/redux/services/dashboardApi"
import Loader from "../Loader"

const dateRangeOptions = [
    { label: "Weekly", value: "week" },
    { label: "Monthly", value: "month" },
    { label: "Yearly", value: "year" },
]

const InterviewsLevelBreakdown: React.FC = () => {
    const [selectedPeriod, setSelectedPeriod] = useState<string>("week") // Default to today

    const { data, isLoading, isFetching, refetch } = useGetLevelCountsByJobPriorityQuery(selectedPeriod)

    const chatrData = [
        { label: "L1", key: "totalL1" },
        { label: "L2", key: "totalL2" },
        { label: "L3", key: "totalL3" },
        { label: "L4", key: "totalL4" },
    ]

    const finelChartData = chatrData?.map((item) => {
        const value = data?.[item?.key]
        return { ...item, value: parseInt(value || 0) }
    })

    const max = Math.max(1, ...finelChartData.map((d) => d.value))

    const handlePeriodChange = (newPeriod: string) => {
        if (newPeriod === selectedPeriod) {
            return // Same period selected, do nothing
        }
        setSelectedPeriod(newPeriod)
    }


    return (
        <section className="card s4" style={{ position: "relative" }}>
            <Loader isLoading={isLoading || isFetching} inline={true} />
            <div className="ch">
                <h3>Interviews Level Breakdown</h3>
                <div className="r"><PeriodSelect label="Time Period" options={dateRangeOptions} value={selectedPeriod} onChange={handlePeriodChange} /></div>
            </div>
            <div className="bars" style={{ height: 140 }}>
                {finelChartData.map((d) => (
                    <div key={d.label} className="bc">
                        <b style={{ fontSize: 11 }}>{d.value}</b>
                        <Bar className="bv b2" percent={(d.value / max) * 80} title={`${d.label} - ${d.value}`} />
                        <small>{d.label}</small>
                    </div>
                ))}
            </div>
        </section>
    )
}

export default InterviewsLevelBreakdown
