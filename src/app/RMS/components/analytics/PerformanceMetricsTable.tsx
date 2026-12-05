// components/PerformanceMetricsTable.tsx
import React, { useEffect, useState } from "react";
import PeriodSelect from "../rms-hv/PeriodSelect";
import { HvIcon } from "@/features/hv/HvIcon";
import { getDateRangeForPeriod } from "@/lib/date-utils";
import { useGetDashboardCountQuery, useGetDetailPerformanceQuery } from "@/redux/services/dashboardApi";

type Recruiter = {
  name: string;
  performance: "Excellent" | "Very Good" | "Good" | "Average";
  jobs: number;
  candidates: number;
  interviews: number;
  successRate: string;
  avgTime: string;
  efficiency: string;
};

const recruiters: Recruiter[] = [
  {
    name: "Surya",
    performance: "Excellent",
    jobs: 45,
    candidates: 234,
    interviews: 156,
    successRate: "89%",
    avgTime: "14d",
    efficiency: "95%",
  },
  {
    name: "Bhavan",
    performance: "Very Good",
    jobs: 38,
    candidates: 198,
    interviews: 142,
    successRate: "84%",
    avgTime: "16d",
    efficiency: "92%",
  },
  {
    name: "Retwik",
    performance: "Good",
    jobs: 41,
    candidates: 205,
    interviews: 134,
    successRate: "78%",
    avgTime: "18d",
    efficiency: "88%",
  },
  {
    name: "Kiran",
    performance: "Average",
    jobs: 32,
    candidates: 167,
    interviews: 98,
    successRate: "72%",
    avgTime: "22d",
    efficiency: "82%",
  },
  {
    name: "Bharath",
    performance: "Average",
    jobs: 28,
    candidates: 145,
    interviews: 89,
    successRate: "75%",
    avgTime: "19d",
    efficiency: "85%",
  },
];

const performanceColors: Record<Recruiter["performance"], string> = {
  Excellent: "bg-purple-100 text-purple-700",
  "Very Good": "bg-purple-100 text-purple-600",
  Good: "bg-purple-100 text-purple-500",
  Average: "bg-purple-100 text-purple-400",
};

const PerformanceMetricsTable: React.FC = () => {
  const [selectedPeriod, setSelectedPeriod] = useState<string>("today")
  const { data, isLoading, isFetching, refetch } = useGetDetailPerformanceQuery(selectedPeriod)
  const [showLoader, setShowLoader] = useState<boolean>(false);
  // Calculate initial date range based on default selected period
  const initialDateRange = getDateRangeForPeriod(selectedPeriod);
  const [currentStartDate, setCurrentStartDate] = useState<string>(
    initialDateRange.startDate
  );
  const [currentEndDate, setCurrentEndDate] = useState<string>(
    initialDateRange.endDate
  );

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
    { label: "Today", value: "today" },
    { label: "Yesterday", value: "yesterday" },
    { label: "Weekly", value: "weekly" },
    { label: "Monthly", value: "monthly" },
    { label: "Yearly", value: "yearly" },
  ];
  return (
    <section className="card flush s7">
      <div className="ch">
        <h3>Detail Performance Metrics</h3>
        <div className="r"><PeriodSelect label="Time Period" options={dateRangeOptions} value={selectedPeriod} onChange={handlePeriodChange} /></div>
      </div>
      <div className="tw" style={{ marginTop: 14 }}>
        <table>
          <thead><tr><th>Recruiter Name</th><th>Jobs</th><th>Candidates</th><th>Interviews</th></tr></thead>
          <tbody>
            {data?.map((rec: any, idx: number) => (
              <tr key={rec.name}>
                <td><b>{idx + 1}. {rec?.name}</b></td>
                <td>{rec?.jobs}</td>
                <td>{rec?.candidates}</td>
                <td>{rec?.interviews}</td>
              </tr>
            ))}
            {(data && data?.length === 0) && <tr><td colSpan={4}><div className="empty"><HvIcon name="users" />Data Not Found</div></td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );

};

export default PerformanceMetricsTable;
