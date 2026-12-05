// components/HiringTrendsChart.tsx
"use client";
import React, { useEffect, useState } from "react";
import PeriodSelect from "../rms-hv/PeriodSelect";
import LineChart from "../rms-hv/LineChart";
import { HvIcon } from "@/features/hv/HvIcon";
import { getDateRangeForPeriod } from "@/lib/date-utils";
import { useGetDashboardCountQuery, useGetHiringChartQuery } from "@/redux/services/dashboardApi";


type AnalyticsData = {
  title: string;
  timePeriod: string;
  percentageIncrease: string;
  isIncrease: boolean;
  total: string;
  totalColor: string;
};


const HiringTrendsChart: React.FC = () => {
  const [selectedPeriod, setSelectedPeriod] = useState<string>("week");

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
    data,
    isLoading,
    refetch,
  } = useGetHiringChartQuery(selectedPeriod);
  console.log("🚀 ~ HiringTrendsChart ~ data:", data)

  const lable = data?.data?.map((item: any) => item?.label)
  console.log("🚀 ~ HiringTrendsChart ~ lable:", lable)
  const value = data?.data?.map((item: any) => item?.count)


  const handlePeriodChange = (newPeriod: string) => {
    if (newPeriod === selectedPeriod) {
      return; // Same period selected, do nothing
    }
    setShowLoader(true);
    setSelectedPeriod(newPeriod);
    const { startDate, endDate } = getDateRangeForPeriod(newPeriod);
    setCurrentStartDate(startDate);
    setCurrentEndDate(endDate);
  };

  useEffect(() => {
    // Refetch when currentStartDate or currentEndDate changes
    if (currentStartDate && currentEndDate) {
      setShowLoader(true);
      refetch().finally(() => {
        // A small delay to ensure the loader is visible for a moment
        setTimeout(() => setShowLoader(false), 300);
      });
    }
  }, [currentStartDate, currentEndDate, refetch]);

  const dateRangeOptions = [
    { label: "Weekly", value: "week" },
    { label: "Monthly", value: "month" },
    { label: "Yearly", value: "year" },
  ];


  return (
    <section className="card s12">
      <div className="ch">
        <h3>Hiring Trends</h3>
        <div className="r"><PeriodSelect label="Time Period" options={dateRangeOptions} value={selectedPeriod} onChange={handlePeriodChange} /></div>
      </div>
      {data?.data?.length > 0
        ? <LineChart values={(value || []).map((v: unknown) => Number(v) || 0)} labels={lable || []} tip={(i) => `${lable?.[i]}: ${value?.[i]}`} height={180} />
        : <div className="empty"><HvIcon name="trend" />Data Not Found</div>}
    </section>
  );
};

export default HiringTrendsChart;
