import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react"

// Login and password reset are handled by Auth0 Universal Login.
// This API only triggers the "forgot password" email via Auth0.

// Define types for forgot password
interface ForgotPasswordRequest {
  email: string
}

interface ForgotPasswordResponse {
  success: boolean
  message: string
  data?: any
}

export const authApi = createApi({
  reducerPath: "authApi",
  baseQuery: fetchBaseQuery({
    baseUrl: "/api/auth/",
    prepareHeaders: (headers) => {
      headers.set("Content-Type", "application/json")
      return headers
    },
  }),
  endpoints: (builder) => ({
    forgotPassword: builder.mutation<ForgotPasswordResponse, ForgotPasswordRequest>({
      query: (credentials) => ({
        url: "forgot-password",
        method: "POST",
        body: credentials,
      }),
      transformErrorResponse: (response: any) => {
        console.error("Forgot Password API Error:", response)
        return {
          status: response.status,
          data: response.data || { message: "Failed to send reset link" },
        }
      },
    }),
  }),
})

export const { useForgotPasswordMutation } = authApi
