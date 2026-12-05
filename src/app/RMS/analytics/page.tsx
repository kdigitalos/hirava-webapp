// "use client"

// import PrivateLayout from "@/components/Layout/PrivateLayout"
// import ChatBot from "@/components/analytics/ChatBot"
// import MostActiveUsersChart from "@/components/analytics/MostActiveUsersChart"

// const page = () => {
//   return (
//     <PrivateLayout>
//       <div className="md:px-8 px-4">
//         <div className="flex justify-between items-center z-10 py-10">
//           <h1 className="font-bold md:text-[36px] text-2xl text-[#242424]">Analytics</h1>
//         </div>

//         {/* Main Content Grid */}
//         <div className="grid grid-cols-1 lg:grid-cols-7 xl:grid-cols-9 gap-6 xl:gap-12 pb-8">

//           <div className="lg:col-span-4 xl:col-span-6">
//             <MostActiveUsersChart />
//           </div>

//           <div className="lg:col-span-3 xl:col-span-3">
//             <ChatBot />
//           </div>

//         </div>
//       </div>
//     </PrivateLayout>

//   )
// }

// export default page

"use client";

import PrivateLayout from "@/components/Layout/PrivateLayout";
import ChatBot from "@/components/analytics/ChatBot";
import HiringTrendsChart from "@/components/analytics/HiringTrendsChart";
import JobOpeningsStatusChart from "@/components/analytics/JobOpeningsStatusChart";
import LiveBarChart from "@/components/analytics/PipelineOverviewChart";
import PerformanceMetricsTable from "@/components/analytics/PerformanceMetricsTable";
import RecruiterLeaderboardChart from "@/components/analytics/RecruiterLeaderboardChart";
import AnalyticsCard2 from "@/components/common/AnalyticsCard2";
import styles from "@/components/analytics/analytics.module.css";
import { getDateRangeForPeriod } from "@/lib/date-utils";
import { useGetAnalyticsQuery, useGetDashboardCountQuery } from "@/redux/services/dashboardApi";
import { useEffect, useState } from "react";

type AnalyticsData = {
  title: string;
  timePeriod: string;
  percentageIncrease: string;
  isIncrease: boolean;
  total: string;
  totalColor: string;
  icon?: string;
  tone?: string;
};

const dateRangeOptions = [
  { label: "Today", value: "today" },
  { label: "Yesterday", value: "yesterday" },
  { label: "Weekly", value: "week" },
  { label: "Monthly", value: "month" },
  { label: "Yearly", value: "year" },
];

const page = () => {
  const [showChatBot, setShowChatBot] = useState(false);

  const [selectedPeriod, setSelectedPeriod] = useState<string>("today");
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
  } = useGetAnalyticsQuery(selectedPeriod);
  console.log("🚀 ~ page ~ dashboardData:", dashboardData)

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

  const analyticsData: AnalyticsData[] = [
    {
      title: "Total Jobs Applications",
      timePeriod: `Last ${selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)
        }`, // Dynamically update time period
      percentageIncrease:
        (dashboardData?.totalApplications?.change?.toString() && dashboardData?.totalApplications?.change?.toString()) || 0,
      isIncrease: true,
      total: dashboardData?.totalApplications?.value?.toString() || "0",
      totalColor: "text-[#5F65FA]",
      icon: "file",
    },
    // {
    //   title: " Applications This Month",
    //   timePeriod: `Last ${selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)
    //     }`,
    //   percentageIncrease:
    //     dashboardData?.candidatesAppliedPercentIncrease?.toString() || "0%",
    //   isIncrease: true,
    //   total: dashboardData?.totalCandidatesApplied?.toString() || "0",
    //   totalColor: "text-[#64D5AB]",
    // },
    {
      title: "Overall Conversion Rate",
      timePeriod: `Last ${selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)
        }`,
      percentageIncrease:
        (dashboardData?.totalHiredCandidates?.change?.toString() && dashboardData?.totalHiredCandidates?.change?.toString()) || 0,
      isIncrease: true,
      total: dashboardData?.totalHiredCandidates?.value?.toString() || "0",
      totalColor: "text-[#5D96FF]",
      icon: "target",
      tone: "ic-green",
    },
    {
      title: "Total Interview",
      timePeriod: `Last ${selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)
        }`,
      percentageIncrease:
        (dashboardData?.totalInterviews?.change?.toString() && dashboardData?.totalInterviews?.change?.toString()) || 0,
      isIncrease: true,
      total: dashboardData?.totalInterviews?.value?.toString() || "0",
      totalColor: "text-[#64D5AB]",
      icon: "cal",
      tone: "ic-blue",
    },
  ];

  return (
    <PrivateLayout>
      {/* Markup follows the approved prototype (new screens/analytics.html); queries, period filter and widgets unchanged. */}
      <div className="hv" data-page="analytics">
        <div className="ph">
          <div><h1>Analytics</h1></div>
          <div className="actions" style={{ alignItems: "center" }}>
            <label htmlFor="rms-analytics-period" style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600 }}>Time Period</label>
            <select id="rms-analytics-period" className="input" value={selectedPeriod} onChange={(e) => handlePeriodChange(e.target.value)}>
              {dateRangeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>

        <div className="kpis">
          {analyticsData?.map((data, index) => (
            <AnalyticsCard2 key={index} analyticsData={data} />
          ))}
        </div>

        <div className="grid g12">
          <LiveBarChart />
          <RecruiterLeaderboardChart />
          <PerformanceMetricsTable />
          <JobOpeningsStatusChart />
          <HiringTrendsChart />
        </div>
      </div>

      {/* Floating assistant: same toggle and chat as before. */}
      <button type="button" className={styles.fab} title="AI Assistant" aria-label="AI Assistant" aria-expanded={showChatBot} onClick={() => setShowChatBot(!showChatBot)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" /></svg>
      </button>
      {showChatBot && <ChatBot />}
    </PrivateLayout>
  );
};

export default page;
