import { createSlice, type PayloadAction } from "@reduxjs/toolkit"

interface JobPayload {
  jobTitle: string
  companyName: string
  location: string // Changed from string[] to string
  jobDescription: string
  noOfOpenings: number
  budget: number
  recruiter: string
  jobLink: string
  hiringDueDate: string
  hiringFlow: string
  workMode: string
  status: string
  jobType: string
}

interface jobPostingState {
  jobCount: number
  jobPostData: JobPayload
}

const initialState: jobPostingState = {
  jobCount: 0,
  jobPostData: {
    jobTitle: "",
    companyName: "",
    location: "", // Changed from [] to ""
    jobDescription: "",
    noOfOpenings: 0,
    budget: 0,
    recruiter: "",
    jobLink: "",
    hiringDueDate: "",
    hiringFlow: "",
    workMode: "",
    status: "",
    jobType: "",
  },
}

export const jobPostingSlice = createSlice({
  name: "jobPosting",
  initialState,
  reducers: {
    countHandler: (state, action: PayloadAction<number>) => {
      state.jobCount = action.payload
    },
    jobHandler: (state, action: PayloadAction<JobPayload>) => {
      state.jobPostData = action.payload
    },
  },
})

export const { countHandler, jobHandler } = jobPostingSlice.actions

export default jobPostingSlice.reducer
