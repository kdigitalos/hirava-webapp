// import { getCookie } from '@/lib/auth.cookie';
// import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

// export const feedbackApi = createApi({
//     reducerPath: 'feedbackApi',
//     baseQuery: fetchBaseQuery({
//         baseUrl: '/api/',
//         prepareHeaders: (headers, { getState }) => {
//             // Get token from localStorage
//             const token = getCookie("token")
//             if (token) {
//                 headers.set("Authorization", `Bearer ${token}`)
//             }
//             headers.set("Content-Type", "application/json")
//             return headers
//         },
//     }),
//     tagTypes: ['Feedback'],
//     endpoints: (builder) => ({
//         createInterviewSchedule: builder.mutation<any, any>({
//             query: (interviewData) => ({
//                 url: 'feedback',
//                 method: 'POST',
//                 body: interviewData,
//             }),
//             invalidatesTags: ['Feedback'],
//         }),
//         getInterviewScheduleByJobId: builder.query<any, string | number>({
//             query: (interviewId) => ({
//                 url: `feedback?interviewId=${interviewId}`,
//                 method: 'GET',
//             }),
//             providesTags: ['Feedback'],
//         }),

//     }),
// });

// export const { useCreateInterviewScheduleMutation, useGetInterviewScheduleByJobIdQuery } = feedbackApi; 

import { getCookie } from "@/lib/auth.cookie"
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react"

export const feedbackApi = createApi({
    reducerPath: "feedbackApi",
    baseQuery: fetchBaseQuery({
        baseUrl: "/api/",
        prepareHeaders: (headers, { getState }) => {
            const token = getCookie("token")
            if (token) {
                headers.set("Authorization", `Bearer ${token}`)
            }
            headers.set("Content-Type", "application/json")
            return headers
        },
    }),
    tagTypes: ["Feedback"],
    endpoints: (builder) => ({
        createFeedback: builder.mutation<any, any>({
            // Renamed mutation
            query: (feedbackData) => ({
                url: "feedback", // Endpoint for feedback submission
                method: "POST",
                body: feedbackData,
            }),
            invalidatesTags: ["Feedback"],
        }),
        updateFeedback: builder.mutation<any, { id: number; data: any }>({
            query: ({ id, data }) => ({
                url: `feedback?id=${id}`,
                method: "PUT",
                body: data,
            }),
            invalidatesTags: ["Feedback"],
        }),
        getFeedback: builder.query<any, string | number>({
            query: (interviewId) => ({
                url: `feedback?interviewId=${interviewId}`,
                method: "GET",
            }),
            providesTags: ["Feedback"],
        }),
        getSingleFeedbackById: builder.query<any, number>({
            // New query for single feedback by ID
            query: (id) => ({
                url: `feedback?id=${id}`,
                method: "GET",
            }),
            providesTags: ["Feedback"],
        }),
    }),
})

export const { useCreateFeedbackMutation, useUpdateFeedbackMutation, useGetFeedbackQuery, useGetSingleFeedbackByIdQuery } = feedbackApi // Export renamed hook
