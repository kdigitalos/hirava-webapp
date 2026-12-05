export function formatDateToYYYYMMDD(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0") // Months are 0-indexed
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function getDateRangeForPeriod(period: string): { startDate: string; endDate: string } {
  const today = new Date()
  today.setHours(0, 0, 0, 0) // Normalize to start of day for consistent calculations

  const startDate = new Date(today)
  const endDate = new Date(today)

  switch (period) {
    case "today":
      // startDate and endDate are already today
      break
    case "yesterday":
      startDate.setDate(today.getDate() - 1)
      endDate.setDate(today.getDate() - 1)
      break
    case "weekly":
      startDate.setDate(today.getDate() - 6) // Last 7 days including today
      break
    case "monthly":
      startDate.setMonth(today.getMonth() - 1)
      break
    case "all":
      return {
        startDate: "all",
        endDate: formatDateToYYYYMMDD(endDate),
      }
    case "yearly":
      startDate.setFullYear(today.getFullYear() - 1)
      break
    default:
      // Default to today if an unknown period is passed
      break
  }

  return {
    startDate: formatDateToYYYYMMDD(startDate),
    endDate: formatDateToYYYYMMDD(endDate),
  }
}
