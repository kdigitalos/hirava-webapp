// services/jobApi.ts
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const jobApi = createApi({
  reducerPath: "jobApi", // This is the key for the API slice in the store
  baseQuery: fetchBaseQuery({ baseUrl: "https://your-api.com/api" }), // Set your API base URL here
  endpoints: (builder) => ({
    getJobs: builder.query<any[], void>({
      query: () => "/jobs", // API endpoint to get jobs
    }),
    createJob: builder.mutation<any, Partial<any>>({
      query: (newJob) => ({
        url: "/jobs", // API endpoint to create a new job
        method: "POST",
        body: newJob,
      }),
    }),
    updateJob: builder.mutation<any, { id: string; updatedData: any }>({
      query: ({ id, updatedData }) => ({
        url: `/jobs/${id}`, // API endpoint to update a job
        method: "PUT",
        body: updatedData,
      }),
    }),
    deleteJob: builder.mutation<any, string>({
      query: (id) => ({
        url: `/jobs/${id}`, // API endpoint to delete a job
        method: "DELETE",
      }),
    }),
  }),
});

// const { data: jobOpenings, isLoading: jobLoading, isError: jobError } = useGetJobOpeningsQuery({ page, pageSize });
// const [addJob, { isLoading, error, isSuccess }] = useAddJobMutation()
// const handleAdd = async () => {
//     try {
//       await addJob({ title: 'New Job', description: '...' }).unwrap()
//       alert('Job added successfully')
//     } catch (err: any) {
//       console.error('Add job error:', err)
//     }
//   }
// const [updateJob, { isLoading, error }] = useUpdateJobMutation()

// const handleUpdate = async () => {
//   try {
//     await updateJob({ id, updatedData: { title: 'Updated Title' } }).unwrap()
//     alert('Updated successfully')
//   } catch (err) {
//     console.error('Update error:', err)
//   }
// }

// const [deleteJob, { isLoading, error }] = useDeleteJobMutation()

// const handleDelete = async () => {
//   try {
//     await deleteJob(id).unwrap()
//     alert('Deleted successfully')
//   } catch (err) {
//     console.error('Delete error:', err)
//   }
// }

// daynamic pagination

// const { data: jobOpenings, isLoading, isError } = useGetJobOpeningsQuery({ page: 1, pageSize: 10 });

export const {
  useGetJobsQuery,
  useCreateJobMutation,
  useUpdateJobMutation,
  useDeleteJobMutation,
} = jobApi;
