import { getCookie } from "@/lib/auth.cookie";
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

// Define types for dashboard analytics
interface DashboardCountResponse {
  totalJobsCreated: number;
  totalCandidatesApplied: number;
  totalInterviewsPending: number;
  jobsCreatedPercentIncrease: number;
  candidatesAppliedPercentIncrease: number;
  interviewsPendingPercentIncrease: number;
}

interface DashboardChartResponse {
  data: { name: string; value: number }[];
}

export const dashboardApi = createApi({
  reducerPath: "dashboardApi",
  baseQuery: fetchBaseQuery({
    baseUrl: "/api/",
    prepareHeaders: (headers, { getState }) => {
      // Get token from localStorage
      const token = getCookie("token");
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      headers.set("Content-Type", "application/json");
      return headers;
    },
  }),
  tagTypes: ["Dashboard"],
  endpoints: (builder) => ({
    getDashboardCount: builder.query<
      DashboardCountResponse,
      { startDate: string; endDate: string }
    >({
      query: ({ startDate, endDate }) =>
        `dashboard/count?startDate=${startDate}&endDate=${endDate}`,
      providesTags: ["Dashboard"],
    }),
    getDashboardChart: builder.query<DashboardChartResponse, string | void>({
      query: (url) => url || "dashboard/chart",
      providesTags: ["Dashboard"],
    }),
    getCandidatesPipeline: builder.query<any, string | void>({
      query: (priority) =>
        `candidate/chart?priority=${priority ? priority : ""}`,
      providesTags: ["Dashboard"],
    }),
    getLevelCountsByJobPriority: builder.query<any, string | number>({
      query: (priority) => ({
        url: `interview/levelCounts?priority=${priority}`,
        method: "GET",
      }),
      providesTags: ["Dashboard"],
    }),
    getUpcommingInterviews: builder.query<any, string | number>({
      query: (priority) => ({
        url: `interview/upcomming?priority=${priority}`,
        method: "GET",
      }),
      providesTags: ["Dashboard"],
    }),
    getJobStatus: builder.query<any, string | number>({
      query: (priority) => ({
        url: `jobOpenings/chart?priority=${priority}`,
        method: "GET",
      }),
      providesTags: ["Dashboard"],
    }),
    getJobOpeningsActive: builder.query<any, string | number>({
      query: (priority) => ({
        url: `jobOpenings/active?priority=${priority}`,
        method: "GET",
      }),
      providesTags: ["Dashboard"],
    }),
    getCandidateRecent: builder.query<any, string | number>({
      query: (priority) => ({
        url: `candidate/recent?priority=${priority}`,
        method: "GET",
      }),
      providesTags: ["Dashboard"],
    }),
    getDetailPerformance: builder.query<any, string | number>({
      query: (priority) => ({
        url: `dashboard/detailPerformanceMetrics?priority=${priority}`,
        method: "GET",
      }),
      providesTags: ["Dashboard"],
    }),
    getAnalytics: builder.query<any, string | number>({
      query: (priority) => ({
        url: `dashboard/metrics?priority=${priority}`,
        method: "GET",
      }),
      providesTags: ["Dashboard"],
    }),
    getHiringChart: builder.query<any, string | number>({
      query: (priority) => ({
        url: `candidate/hiringChart?priority=${priority}`,
        method: "GET",
      }),
      providesTags: ["Dashboard"],
    }),
  }),
});

export const {
  useGetDashboardCountQuery,
  useGetDashboardChartQuery,
  useGetCandidatesPipelineQuery,
  useGetLevelCountsByJobPriorityQuery,
  useGetUpcommingInterviewsQuery,
  useGetJobStatusQuery,
  useGetJobOpeningsActiveQuery,
  useGetCandidateRecentQuery,
  useGetDetailPerformanceQuery,
  useGetAnalyticsQuery,
  useGetHiringChartQuery,
} = dashboardApi;
