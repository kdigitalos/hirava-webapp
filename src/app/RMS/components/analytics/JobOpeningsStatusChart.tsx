"use client";

import React, { useState } from "react";
import StatusRing from "../rms-hv/StatusRing";

import { useGetJobStatusQuery } from "@/redux/services/dashboardApi";
import PeriodSelect from "../rms-hv/PeriodSelect";



const dateRangeOptions = [
  { label: "Weekly", value: "week" },
  { label: "Monthly", value: "month" },
  { label: "Yearly", value: "year" },
]

export default function JobOpeningsStatusChart() {
  const [selectedPeriod, setSelectedPeriod] = useState<string>("week");
  const { data, isFetching, isError } = useGetJobStatusQuery(selectedPeriod, { skip: !selectedPeriod })

  const chartData = [
    { name: 'Upcoming', itemStyle: { color: "var(--ac-lighter,#c4b5fd)" } },
    { name: 'Ongoing', itemStyle: { color: "var(--ac,#7c3aed)" } },
    { name: 'On hold', itemStyle: { color: "#fbbf24" } },
    { name: 'Completed', itemStyle: { color: "var(--ac-end,#5164f3)" } }
  ];

  const finelChartData = chartData?.map((item) => {
    const value = data?.data?.find((i: any) => i?.name === item?.name)
    return { ...item, value: parseInt(value?.count || 0) }
  })


  const handlePeriodChange = (newPeriod: string) => {
    setSelectedPeriod(newPeriod)
  }


  return (
    <section className="card s5">
      <div className="ch">
        <h3>Job Openings Status</h3>
        <div className="r"><PeriodSelect label="Time Period" options={dateRangeOptions} value={selectedPeriod} onChange={handlePeriodChange} /></div>
      </div>
      <StatusRing data={finelChartData.map(item => ({ ...item, color: item.itemStyle.color }))} loading={isFetching} error={isError} unit="jobs" />
    </section>
  );

}
