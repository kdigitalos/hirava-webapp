import { getCookie } from "@/lib/auth.cookie";
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

// Define types for job openings
interface CreateJobOpeningRequest {
  jobTitle: string
  companyName: string
  location: string
  jobDescription: string
  noOfOpenings: number
  budget: number
  recruiter: string
  jobLink: string
  hiringDueDate: string
  hiringFlow: string
  extraFields?: any
  workMode: string
  status: string
  jobType: string
  createdBy?: string // Optional field for createdBy
}

interface JobOpeningResponse {
  message: string
  data: {
    id: number
    jobTitle: string
    jobId: string
    jobDescription: string
    location: string // Changed from string[] to string
    noOfOpenings: number
    budget: number
    recruiter: string
    jobLink: string
    hiringDueDate: string
    hiringFlow: string
    createdAt: string
    updatedAt: string
    workMode: string
    status: string
    jobType: string
    createdBy: string
  }
}

interface JobOpeningData {
  id: number
  jobTitle: string
  companyName: string | null
  jobId: string
  jobDescription: string
  jobLink: string
  budget: number
  requiredSkills: string[]
  noOfOpenings: number
  extraFields: any
  location: string // Changed from string | null to string
  recruiter: string
  hiringDueDate: string
  candidateIds: any[]
  // hiringFlow: any[]
  hiringFlow: string
  createdAt: string
  updatedAt: string
  candidates: any[]
  workMode: string
  status: string
  jobType: string
  createdBy: string
}

interface GetJobOpeningsResponse {
  message: string;
  data: JobOpeningResponse["data"][];
}

interface SingleJobOpeningResponse {
  message: string
  data: JobOpeningData
}

export const jobOpeningsApi = createApi({
  reducerPath: "jobOpeningsApi",
  baseQuery: fetchBaseQuery({
    baseUrl: "/api/",
    prepareHeaders: (headers, { getState }) => {
      // Get token from localStorage or Redux state
      const token = getCookie("token");
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      headers.set("Content-Type", "application/json");
      return headers;
    },
  }),
  tagTypes: ["JobOpening", "JobPosting", "JobCandidate", "Dashboard"],
  endpoints: (builder) => ({
    createJobOpening: builder.mutation<JobOpeningResponse, CreateJobOpeningRequest>({
      query: (jobData) => ({
        url: "jobOpenings",
        method: "POST",
        body: jobData,
      }),
      invalidatesTags: ["JobOpening", "Dashboard"],
      transformErrorResponse: (response: any) => {
        console.error("Create Job Opening API Error:", response);
        return {
          status: response.status,
          data: response.data || { message: "Failed to create job opening" },
        };
      },
    }),
    getJobOpenings: builder.query<any, any>({
      query: ({ jobType, workMode, myJob, searchKey, status }) => `jobOpenings?${searchKey ? `&searchKey=${searchKey}` : ""}${myJob ? `&myJob=${myJob}` : ""}${jobType ? `&jobType=${jobType}` : ""}${workMode ? `&workMode=${workMode}` : ""}${status ? `&status=${status}` : ""}`,
      providesTags: ["JobOpening"],
    }),
    // New single job opening query
    getJobOpeningById: builder.query<SingleJobOpeningResponse, number>({
      query: (id) => `jobOpenings?id=${id}`,
      providesTags: (result, error, id) => [{ type: "JobOpening", id }],
    }),
    updateJobOpening: builder.mutation<JobOpeningResponse, { id: number; data: Partial<CreateJobOpeningRequest> }>({
      query: ({ id, data }) => ({
        url: `jobOpenings?id=${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["JobOpening", "Dashboard"],
    }),
    deleteJobOpening: builder.mutation<{ message: string }, number>({
      query: (id) => ({
        url: `jobOpenings/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["JobOpening", "Dashboard"],
    }),
    createJobPosting: builder.mutation({
      query: (jobData) => ({
        url: "jobPosting",
        method: "POST",
        body: jobData,
      }),
      invalidatesTags: ["JobPosting"],
      transformErrorResponse: (response: any) => {
        return {
          status: response.status,
          data: response.data || { message: "Failed to create job posting" },
        };
      },
    }),
    getJobPosting: builder.query({
      query: () => "jobPosting",
      providesTags: ["JobPosting"],
    }),
    updateJobPosting: builder.mutation({
      query: ({ id, data }) => ({
        url: `jobPosting/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["JobPosting"],
    }),
    deleteJobPosting: builder.mutation({
      query: (id) => ({
        url: `jobPosting/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["JobPosting"],
    }),
    createJobCandidate: builder.mutation({
      query: (jobData) => ({
        url: "candidateFormDetails",
        method: "POST",
        body: jobData,
      }),
      invalidatesTags: ["JobCandidate"],
      transformErrorResponse: (response: any) => {
        return {
          status: response.status,
          data: response.data || { message: "Failed to create job posting" },
        };
      },
    }),
    getJobCandidate: builder.query({
      query: (jobOpeningId?: number) => ({
        url: jobOpeningId ? `candidateFormDetails?jobOpeningId=${jobOpeningId}` : "candidateFormDetails",
      }),
      providesTags: ["JobCandidate"],
    }),
    getJobCandidateById: builder.query({
      query: (id: number) => ({
        url: `candidateFormDetails/${id}`,
      }),
      providesTags: ["JobCandidate"],
    }),
    updateCandidate: builder.mutation({
      query: ({ id, data }) => ({
        url: `candidateFormDetails/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["JobCandidate"],
    }),
    deleteJobCandidate: builder.mutation({
      query: (id) => ({
        url: `candidateFormDetails/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["JobCandidate"],
    }),
    getCandidateCountByJobOpeningId: builder.query({
      query: (id) => `candidate/count?id=${id}`,
      providesTags: ["JobCandidate"],
    }),
  }),
});

export const {
  useCreateJobOpeningMutation,
  useGetJobOpeningsQuery,
  useGetJobOpeningByIdQuery,
  useUpdateJobOpeningMutation,
  useDeleteJobOpeningMutation,
  useCreateJobPostingMutation,
  useGetJobPostingQuery,
  useUpdateJobPostingMutation,
  useDeleteJobPostingMutation,
  useCreateJobCandidateMutation,
  useGetJobCandidateQuery,
  useGetJobCandidateByIdQuery,
  useUpdateCandidateMutation,
  useDeleteJobCandidateMutation,
  useGetCandidateCountByJobOpeningIdQuery,
} = jobOpeningsApi;
