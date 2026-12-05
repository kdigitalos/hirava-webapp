import { getCookie } from "@/lib/auth.cookie"
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react"

// Define types for candidate
interface CandidateField {
  name: string
  type: string
  label: string
  value: any
  mandator: boolean
  isChecked: boolean
  options?: Array<{ label: string; value: string }>
}

interface CandidateResponse {
  data: {
    id: number
    jobOpeningId: number
    object: CandidateField[]
    status: string
    hiringFlow: string
    /** Answers to the job's application questions (older records may hold an empty object). */
    questions?: unknown
    createdAt: string
    updatedAt: string
  }
}

interface UpdateCandidateRequest {
  jobOpeningId: number
  object: CandidateField[]
}


export const candidatesApi = createApi({
  reducerPath: "candidatesApi",
  baseQuery: fetchBaseQuery({
    baseUrl: "/api/",
    prepareHeaders: (headers, { getState }) => {
      // Get token from localStorage
      const token = getCookie("token")
      if (token) {
        headers.set("Authorization", `Bearer ${token}`)
      }
      headers.set("Content-Type", "application/json")
      return headers
    },
  }),
  tagTypes: ["Candidate", "Dashboard"],
  endpoints: (builder) => ({
    createCandidate: builder.mutation({
      query: (candidateData) => ({
        url: "candidate",
        method: "POST",
        body: candidateData,
      }),
      invalidatesTags: ["Candidate", "Dashboard"],
      transformErrorResponse: (response: any) => {
        console.error("Create Candidate API Error:", response)
        return {
          status: response.status,
          data: response.data || { message: "Failed to create candidate" },
        }
      },
    }),
    getCandidates: builder.query<any, void>({
      query: () => "candidate",
      providesTags: ["Candidate"],
    }),
    // New endpoint to get candidate by ID
    getCandidateById: builder.query<CandidateResponse, number>({
      query: (id) => `candidate?id=${id}`,
      providesTags: (result, error, id) => [{ type: "Candidate", id }],
      transformErrorResponse: (response: any) => {
        console.error("Get Candidate By ID API Error:", response)
        return {
          status: response.status,
          data: response.data || { message: "Failed to get candidate details" },
        }
      },
    }),

    getJobCandidates: builder.query<any, void>({
      query: () => "candidate/jobOpenings",
      providesTags: ["Candidate"],
    }),
    getDropJob: builder.query<any, void>({
      query: () => "jobOpenings/drops",
      providesTags: ["Candidate"],
    }),
    updateCandidate: builder.mutation({
      query: ({ id, data }) => ({
        url: `candidate?id=${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Candidate", "Dashboard"],
    }),
    deleteCandidate: builder.mutation({
      query: (id) => ({
        url: `candidate/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Candidate", "Dashboard"],
    }),
    getCandidatesByJobOpeningId: builder.query({
      query: (data) => `jobOpenings/candidate?id=${data?.id}${data?.interviewStatus ? `&interviewStatus=${data?.interviewStatus}` : ''}`,
      providesTags: ["Candidate"],
    }),
    getCandidateNames: builder.query<any, number | void>({
      query: (jobOpeningId) =>
        jobOpeningId
          ? `candidate/candidateNames?jobOpeningId=${jobOpeningId}`
          : 'candidate/candidateNames',
      providesTags: ["Candidate"],
    }),
  }),
})

export const { useCreateCandidateMutation, useGetCandidatesQuery, useGetCandidateByIdQuery, useGetJobCandidatesQuery, useGetDropJobQuery, useUpdateCandidateMutation, useDeleteCandidateMutation, useGetCandidatesByJobOpeningIdQuery, useGetCandidateNamesQuery } =
  candidatesApi
