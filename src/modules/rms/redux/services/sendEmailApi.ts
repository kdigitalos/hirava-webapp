import { getCookie } from '@/lib/auth.cookie';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export const sendEmailApi = createApi({
    reducerPath: 'sendEmailApi',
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
    tagTypes: ['sendEmails'],
    endpoints: (builder) => ({
        sendEmailSchedule: builder.mutation<any, any>({
            query: (emailData) => ({
                url: 'sendEmails',
                method: 'POST',
                body: emailData,
            }),
            invalidatesTags: ['sendEmails'],
        }),
    }),
});

export const { useSendEmailScheduleMutation } = sendEmailApi; 