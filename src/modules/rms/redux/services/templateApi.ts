import { getCookie } from "@/lib/auth.cookie"
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react"

// Define types for templates
interface CreateTemplateRequest {
  subject: string
  body: string
}

interface TemplateResponse {
  message: string
  data: {
    id: number
    subject: string
    body: string
    createdAt: string
    updatedAt: string
  }
}

interface GetTemplatesResponse {
  message: string
  data: TemplateResponse["data"][]
}

export const templateApi = createApi({
  reducerPath: "templateApi",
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
  tagTypes: ["Template"],
  endpoints: (builder) => ({
    createTemplate: builder.mutation<TemplateResponse, CreateTemplateRequest>({
      query: (templateData) => ({
        url: "template",
        method: "POST",
        body: templateData,
      }),
      invalidatesTags: ["Template"],
      transformErrorResponse: (response: any) => {
        console.error("Create Template API Error:", response)
        return {
          status: response.status,
          data: response.data || { message: "Failed to create template" },
        }
      },
    }),
    getTemplates: builder.query<GetTemplatesResponse, void>({
      query: () => "template",
      providesTags: ["Template"],
    }),
    updateTemplate: builder.mutation<TemplateResponse, { id: number; data: Partial<CreateTemplateRequest> }>({
      query: ({ id, data }) => ({
        url: `template/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Template"],
    }),
    deleteTemplate: builder.mutation<{ message: string }, number>({
      query: (id) => ({
        url: `template/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Template"],
    }),
  }),
})

export const { useCreateTemplateMutation, useGetTemplatesQuery, useUpdateTemplateMutation, useDeleteTemplateMutation } =
  templateApi
