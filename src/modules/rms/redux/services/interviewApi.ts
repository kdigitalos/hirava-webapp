import { getCookie } from '@/lib/auth.cookie';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export const interviewApi = createApi({
    reducerPath: 'interviewApi',
    baseQuery: fetchBaseQuery({
        baseUrl: '/api/',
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
    tagTypes: ['Interview', 'Dashboard'],
    endpoints: (builder) => ({
        createInterview: builder.mutation<any, any>({
            query: (interviewData) => ({
                url: 'interview',
                method: 'POST',
                body: interviewData,
            }),
            invalidatesTags: ['Interview', 'Dashboard'],
        }),
        getInterviewsByJobId: builder.query<any, string | number>({
            query: (jobId) => ({
                url: `interview?jobId=${jobId}`,
                method: 'GET',
            }),
            providesTags: ['Interview'],
        }),
        getInterviews: builder.query<any, void>({
            query: () => ({
                url: `jobOpenings/interview`,
                method: 'GET',
            }),
            providesTags: ['Interview'],
        }),
        getLevelCountsByJobId: builder.query<any, string | number>({
            query: (jobId) => ({
                url: `interview/levelCounts?jobId=${jobId}`,
                method: 'GET',
            }),
            providesTags: ['Interview'],
        }),
        getSingleInterviewsById: builder.query<any, string | number>({
            query: (id) => ({
                url: `interview?id=${id}`,
                method: 'GET',
            }),
            providesTags: ['Interview'],
        }),
        getSingleInterviewsByCandidateId: builder.query<any, string | number>({
            query: (candidateId) => ({
                url: `interview?candidateId=${candidateId}`,
                method: 'GET',
            }),
            providesTags: ['Interview'],
        }),

        // Add update interview endpoint
        updateInterview: builder.mutation<any, { id: number; data: any }>({
            query: ({ id, data }) => ({
                url: `interview?id=${id}`,
                method: "PUT",
                body: data,
            }),
            invalidatesTags: (result, error, { id }) => [{ type: "Interview", id }],
        }),
        // Add more endpoints as needed
    }),
});

export const { useCreateInterviewMutation, useGetInterviewsByJobIdQuery, useGetInterviewsQuery, useGetLevelCountsByJobIdQuery, useGetSingleInterviewsByIdQuery, useGetSingleInterviewsByCandidateIdQuery, useUpdateInterviewMutation } = interviewApi; 