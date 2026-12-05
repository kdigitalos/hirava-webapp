import { getCookie } from '@/lib/auth.cookie';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export const interviewScheduleApi = createApi({
    reducerPath: 'interviewScheduleApi',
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
    tagTypes: ['InterviewSchedule'],
    endpoints: (builder) => ({
        createInterviewSchedule: builder.mutation<any, any>({
            query: (interviewData) => ({
                url: 'interviewSchedule',
                method: 'POST',
                body: interviewData,
            }),
            invalidatesTags: ['InterviewSchedule'],
        }),
        getInterviewScheduleByJobId: builder.query<any, string | number>({
            query: (jobId) => ({
                url: `interviewSchedule?jobId=${jobId}`,
                method: 'GET',
            }),
            providesTags: ['InterviewSchedule'],
        }),

    }),
});

export const { useCreateInterviewScheduleMutation, useGetInterviewScheduleByJobIdQuery } = interviewScheduleApi; 