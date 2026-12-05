"use client"
import type React from "react"
import { useState, useEffect } from "react"
import PeriodSelect from "./rms-hv/PeriodSelect"
import LineChart from "./rms-hv/LineChart"
import { useGetDashboardChartQuery } from "@/redux/services/dashboardApi"
import Loader from "./Loader"
import { getDateRangeForPeriod } from "@/lib/date-utils" // New utility

const categories = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

const jobTypeOptions = [
  { label: "All", value: "all" },
  { label: "Total Job's Created", value: "created" },
  { label: "Total Job's Applied", value: "applied" },
  { label: "Total Job's Completed", value: "completed" },
]

const dateRangeOptions = [
  { label: "Today", value: "today" },
  { label: "Yesterday", value: "yesterday" },
  { label: "Weekly", value: "weekly" },
  { label: "Monthly", value: "monthly" },
  { label: "Yearly", value: "yearly" },
]

const JobStatistics: React.FC = () => {
  const [selectedJobType, setSelectedJobType] = useState<string>("all")
  const [selectedPeriod, setSelectedPeriod] = useState<string>("today") // Default to today
  const [showLoader, setShowLoader] = useState<boolean>(false)

  // Calculate initial date range based on default selected period
  const initialDateRange = getDateRangeForPeriod(selectedPeriod)
  const [currentStartDate, setCurrentStartDate] = useState<string>(initialDateRange.startDate)
  const [currentEndDate, setCurrentEndDate] = useState<string>(initialDateRange.endDate)

  // Construct the API URL using startDate and endDate
  const apiUrl = `dashboard/chart?startDate=${currentStartDate}&endDate=${currentEndDate}${selectedJobType && selectedJobType !== "all" ? `&status=${selectedJobType}` : ""}`

  const { data, isLoading, isFetching, refetch } = useGetDashboardChartQuery(apiUrl, {
    refetchOnMountOrArgChange: true,
  })

  const chartData = data?.data?.map((month) => month.value) || Array(12).fill(0)

  const handleJobTypeChange = (value: string) => {
    setSelectedJobType(value)
  }

  const handlePeriodChange = (newPeriod: string) => {
    if (newPeriod === selectedPeriod) {
      return // Same period selected, do nothing
    }
    setShowLoader(true)
    setSelectedPeriod(newPeriod)
    const { startDate, endDate } = getDateRangeForPeriod(newPeriod)
    setCurrentStartDate(startDate)
    setCurrentEndDate(endDate)
  }

  useEffect(() => {
    // Refetch when currentStartDate or currentEndDate changes
    if (currentStartDate && currentEndDate) {
      setShowLoader(true)
      refetch().finally(() => {
        // A small delay to ensure the loader is visible for a moment
        setTimeout(() => setShowLoader(false), 300)
      })
    }
  }, [currentStartDate, currentEndDate, refetch])

  return (
    <section className="card" style={{ position: "relative" }}>
      <Loader isLoading={isLoading || isFetching || showLoader} inline={true} />
      <div className="ch">
        <div><h3>Job Statistics</h3><p style={{ margin: "2px 0 0" }}>Applications overview</p></div>
        <div className="r">
          <PeriodSelect label="Job Type" options={jobTypeOptions} value={selectedJobType} onChange={handleJobTypeChange} />
          <PeriodSelect label="Time Period" options={dateRangeOptions} value={selectedPeriod} onChange={handlePeriodChange} />
        </div>
      </div>
      {/* The year comes from the current start date, as before. */}
      <LineChart values={chartData} labels={categories} tip={(i) => `${categories[i]} ${new Date(currentStartDate).getFullYear()}: ${chartData[i] ?? 0} jobs`} />
    </section>
  )
}

export default JobStatistics
