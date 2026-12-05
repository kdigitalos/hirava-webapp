"use client";

import React, { useEffect, useState } from "react";
import { EChartsOption } from "echarts";
import PeriodSelect from "../rms-hv/PeriodSelect";
import { HvIcon } from "@/features/hv/HvIcon";
import { Bar } from "@/features/hv/primitives";
import { getDateRangeForPeriod } from "@/lib/date-utils";
import { useGetCandidatesPipelineQuery, useGetDashboardCountQuery } from "@/redux/services/dashboardApi";



export default function PipelineOverviewChart() {
  const [selectedPeriod, setSelectedPeriod] = useState<string>("week");

  const {
    data,
    // refetch,
  } = useGetCandidatesPipelineQuery(selectedPeriod)
  // Replace this with your actual API data if available
  const chatrData = [
    { label: "Shortlisted" },
    { label: "Interviewed" },
    { label: "Selected" },
    { label: "Unassessed" },
    { label: "Rejected" }
  ];

  const chartData = chatrData?.map((item) => {
    const value = data?.data?.find((i: any) => i?.status === item?.label)
    return { ...item, value: parseInt(value?.count || 0) }
  })
  const [showLoader, setShowLoader] = useState<boolean>(false);

  // Calculate initial date range based on default selected period
  const initialDateRange = getDateRangeForPeriod(selectedPeriod);
  const [currentStartDate, setCurrentStartDate] = useState<string>(
    initialDateRange.startDate
  );
  const [currentEndDate, setCurrentEndDate] = useState<string>(
    initialDateRange.endDate
  );

  const {
    data: dashboardData,
    isLoading,
    refetch,
  } = useGetDashboardCountQuery({
    startDate: currentStartDate,
    endDate: currentEndDate,
  });

  const handlePeriodChange = (newPeriod: string) => {
    if (newPeriod === selectedPeriod) {
      return // Same period selected, do nothing
    }
    setSelectedPeriod(newPeriod)
  }

  const dateRangeOptions = [
    { label: "Weekly", value: "week" },
    { label: "Monthly", value: "month" },
    { label: "Yearly", value: "year" },
  ]

  const max = Math.max(1, ...chartData.map((d) => d.value));

  return (
    <section className="card s6">
      <div className="ch">
        <h3>Pipeline Overview</h3>
        <div className="r"><PeriodSelect label="Time Period" options={dateRangeOptions} value={selectedPeriod} onChange={handlePeriodChange} /></div>
      </div>
      {data?.data?.length > 0 ? (
        <div className="bars">
          {chartData.map((d) => (
            <div key={d.label} className="bc">
              <b style={{ fontSize: 12 }}>{d.value}</b>
              <Bar percent={(d.value / max) * 85} title={`${d.label}: ${d.value}`} />
              <small>{d.label}</small>
            </div>
          ))}
        </div>
      ) : <div className="empty"><HvIcon name="chart" />Data Not Found</div>}
    </section>
  );

}
