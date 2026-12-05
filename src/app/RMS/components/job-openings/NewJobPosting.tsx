"use client"

import type React from "react"
import { useReducer } from "react"
import { Checkbox } from "@/components/ui/checkbox"
import { ChevronLeft } from "lucide-react"
import DoList from "../DoList"
import Select from "react-select"
import Image from "next/image"
import { motion } from "framer-motion"
import { useRouter } from "next/navigation"
import CreateTemplate from "./CreateTemplate"
import { IoClose } from "react-icons/io5"
import { useAppDispatch } from "@/redux/store"
import { countHandler, jobHandler } from "@/redux/slice/jobPostingSlice"
import dynamic from 'next/dynamic'
import Loader from "@/components/Loader"
import { jobOpeningDontsList, jobOpeningDosList } from "../CommonData"

// Dynamically import the Editor component with SSR disabled
const Editor = dynamic(
  () => import('./RichTextEditor'),
  {
    loading: () => <p>Loading editor...</p>,
    ssr: false
  }
);



type OptionType = {
  value: string
  label: string
}

const cityOptions: OptionType[] = [
  { value: "hyderabad", label: "Hyderabad" },
  { value: "mumbai", label: "Mumbai" },
  { value: "bangalore", label: "Bangalore" },
  { value: "surat", label: "Surat" },
  { value: "delhi", label: "Delhi" },
  { value: "pune", label: "Pune" },
  { value: "chennai", label: "Chennai" },
  { value: "kolkata", label: "Kolkata" },
]

const hiringFlowOptions: OptionType[] = [
  { value: "L1", label: "L1" },
  { value: "L1 - L2", label: "L1 - L2" },
  { value: "L1 - L2 - L3", label: "L1 - L2 - L3" },
  { value: "L1 - L2 - L3 - L4", label: "L1 - L2 - L3 - L4" },
]

export const jobType: OptionType[] = [
  {
    label: "Full Time",
    value: "Full Time",
  },
  {
    label: "Part Time",
    value: "Part Time",
  },
  {
    label: "Internship",
    value: "Internship",
  },
  {
    label: "Contract",
    value: "Contract",
  },
]
export const workMode: OptionType[] = [
  {
    label: "Remote",
    value: "Remote",
  },
  {
    label: "On-site",
    value: "On-site",
  },
  {
    label: "Hybrid",
    value: "Hybrid",
  },
]
export const fStatus: OptionType[] = [
  {
    label: "Upcoming",
    value: "Upcoming",
  },
  {
    label: "Ongoing",
    value: "Ongoing",
  },
  {
    label: "On hold",
    value: "On hold",
  },
  {
    label: "Completed",
    value: "Completed",
  },
]

// Define initial state and reducer
const initialState = {
  checked: false,
  selectedCity: null as OptionType | null,
  isOpen: false,
  isTemplateOpen: false,
  selectedHiringFlow: null as OptionType | null,
  selectedJobType: null as OptionType | null,
  selectedWorkMode: null as OptionType | null,
  isTemplateCreate: false,
  successModal: false,
  jobTitle: "",
  companyName: "",
  jobDescription: "",
  noOfOpenings: "",
  budget: "",
  recruiter: "",
  jobLinks: "",
  hiringDueDate: "",
  status: null as OptionType | null,
  isSubmitting: false,
  errors: {} as {
    jobTitle?: string
    companyName?: string
    location?: string
    jobDescription?: string
    noOfOpenings?: string
    budget?: string
    recruiter?: string
    jobLinks?: string
    hiringDueDate?: string
    hiringFlow?: string
    jobType?: string
    workMode?: string
    status?: string
  },
};

type State = typeof initialState;
type Action =
  | { type: "SET_FIELD"; field: keyof State; value: any }
  | { type: "SET_ERROR"; field: string; value: string | undefined }
  | { type: "SET_ERRORS"; errors: State["errors"] }
  | { type: "CLEAR_ERRORS" }
  | { type: "TOGGLE"; field: keyof State }
  | { type: "RESET" }

const reducer = (state: State, action: Action): State => {
  switch (action.type) {
    case "SET_FIELD":
      return { ...state, [action.field]: action.value }
    case "SET_ERROR":
      return { ...state, errors: { ...state.errors, [action.field]: action.value } }
    case "SET_ERRORS":
      return { ...state, errors: action.errors }
    case "CLEAR_ERRORS":
      return { ...state, errors: {} }
    case "TOGGLE":
      return { ...state, [action.field]: !state[action.field] }
    case "RESET":
      return initialState
    default:
      return state
  }
}

const NewJobPosting: React.FC = () => {
  const [state, dispatch] = useReducer(reducer, initialState)
  const {
    checked,
    selectedCity,
    isOpen,
    isTemplateOpen,
    selectedHiringFlow,
    selectedJobType,
    selectedWorkMode,
    isTemplateCreate,
    successModal,
    jobTitle,
    companyName,
    jobDescription,
    noOfOpenings,
    budget,
    recruiter,
    jobLinks,
    hiringDueDate,
    isSubmitting,
    status,
    errors,
  } = state
  console.log("🚀 ~ NewJobPosting ~ status:", status)

  const router = useRouter()
  const reduxDispatch = useAppDispatch()

  const handleToggle = () => {
    dispatch({ type: "TOGGLE", field: "checked" })
  }

  // Handle template selection
  const handleTemplateSelect = (templateBody: string) => {
    dispatch({ type: "SET_FIELD", field: "jobDescription", value: templateBody })
    dispatch({ type: "SET_FIELD", field: "isTemplateOpen", value: false })
    // Clear job description error if it exists
    if (errors.jobDescription) {
      dispatch({ type: "SET_ERROR", field: "jobDescription", value: undefined })
    }
  }

  // Validation function
  const validateForm = () => {
    const newErrors: typeof errors = {}

    // Job Title validation
    if (!jobTitle?.trim()) {
      newErrors.jobTitle = "Job title is required"
    } else if (jobTitle?.trim().length < 3) {
      newErrors.jobTitle = "Job title must be at least 3 characters long"
    }

    // Company Name validation
    if (!companyName?.trim()) {
      newErrors.companyName = "Company name is required"
    } else if (companyName?.trim().length < 2) {
      newErrors.companyName = "Company name must be at least 2 characters long"
    }

    // Location validation
    // if (!selectedCity) {
    //   newErrors.location = "Please select a location"
    // }

    // Job Description validation
    if (!jobDescription.trim()) {
      newErrors.jobDescription = "Job description is required"
    }

    // No of Openings validation
    if (!noOfOpenings?.trim()) {
      newErrors.noOfOpenings = "Number of openings is required"
    } else if (isNaN(Number(noOfOpenings)) || Number(noOfOpenings) <= 0) {
      newErrors.noOfOpenings = "Please enter a valid number greater than 0"
    }

    // Budget validation
    if (!budget?.trim()) {
      newErrors.budget = "Budget is required"
    } else if (isNaN(Number(budget)) || Number(budget) <= 0) {
      newErrors.budget = "Please enter a valid budget amount"
    }

    // Recruiter validation
    if (!recruiter?.trim()) {
      newErrors.recruiter = "Recruiter name is required"
    } else if (recruiter.trim().length < 2) {
      newErrors.recruiter = "Recruiter name must be at least 2 characters long"
    }

    // Job Links validation
    if (!jobLinks?.trim()) {
      newErrors.jobLinks = "Job link is required"
    } else {
      try {
        new URL(jobLinks?.trim())
      } catch {
        newErrors.jobLinks = "Please enter a valid URL"
      }
    }

    // Hiring Flow validation
    if (!selectedHiringFlow) {
      newErrors.hiringFlow = "Please select a hiring flow"
    }
    if (!selectedJobType) {
      newErrors.jobType = "Please select a job type"
    }
    if (!selectedWorkMode) {
      newErrors.workMode = "Please select a work mode"
    }
    if (!status) {
      newErrors.status = "Please select a status"
    }


    // Hiring Due Date validation
    if (!hiringDueDate) {
      newErrors.hiringDueDate = "Hiring due date is required"
    } else {
      const selectedDate = new Date(hiringDueDate)
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      if (selectedDate < today) {
        newErrors.hiringDueDate = "Hiring due date cannot be in the past"
      }
    }

    dispatch({ type: "SET_ERRORS", errors: newErrors })
    return Object.keys(newErrors).length === 0
  }

  // Handle form submission
  const handleNext = async () => {

    if (isSubmitting) return;

    dispatch({ type: "CLEAR_ERRORS" });

    if (!validateForm()) {

      return;
    }



    const data = {
      jobTitle: jobTitle?.trim(),
      companyName: companyName?.trim(),
      location: selectedCity?.label || "",
      jobDescription: jobDescription,
      noOfOpenings: Number(noOfOpenings),
      budget: Number(budget),
      recruiter: recruiter?.trim(),
      jobLink: jobLinks?.trim(),
      hiringDueDate: hiringDueDate,
      hiringFlow: selectedHiringFlow?.value || "",
      jobType: selectedJobType?.value || "",
      workMode: selectedWorkMode?.value || "",
      status: status?.value || ""
    }

    reduxDispatch(jobHandler(data))

    reduxDispatch(countHandler(1));


    // setIsSubmitting(true);

    // try {
    //   const result = await createJobOpening(data);

    //   if ("data" in result && result.data) {
    //     const { data } = result;

    //     if (data.message && data.data) {
    //       // ✅ Instead of redirect, just update count
    //       dispatch(countHandler(1));
    //     } else {
    //       toast.error("Failed to create job opening");
    //     }
    //   } else if ("error" in result && result.error) {
    //     const errorData = result.error as any;
    //     console.error("Create job opening error:", errorData);
    //     toast.error(errorData.message || "Failed to create job posting");
    //   }
    // } catch (err: any) {
    //   console.error("Unexpected error:", err);
    //   toast.error("An unexpected error occurred. Please try again.");
    // } finally {
    //   setIsSubmitting(false);
    // }
  };

  return (
    <div className="bg-white md:p-8 relative rounded-[30px] p-4 m-4">
      <div
        className="absolute -top-1 right-0 bg-[#F8F9FD] rounded-full p-2 cursor-pointer"
        onClick={() => router.push("/job-openings")}
      >
        <IoClose color="black" size={28} className="" />
      </div>
      <div className="p-2">
        {/* Header with back button and next button */}
        <div className="flex items-center justify-between mb-6">
          <button data-ui="button" className="flex items-center gap-3" onClick={() => router.push("/job-openings")}>
            <ChevronLeft className="mt-0.5 bg-[#E0E7FF] text-[#4F46E5] rounded-[5px] p-0.5" size={25} />
            <span className="text-xl font-medium">Create Job Posting</span>
          </button>
          <button data-ui="button" data-variant="primary"
            className="bg-indigo-600 flex justify-center items-center text-lg hover:bg-[#4F46E5] text-white gap-2 px-8 py-2 rounded-[10px] disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={handleNext}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                Creating...
              </>
            ) : (
              "Next"
            )}
          </button>
        </div>

        {/* Main content - two columns on desktop, one column on mobile */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Form section - takes 2/3 of the screen on desktop */}
          <div className="space-y-4 lg:col-span-2">
            {/* New Fields - 2x2 Grid + 1 Full Width */}
            <div className="space-y-4">

              {/* First Row - 2 fields side by side */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                {/* Job Title Field */}
                <div className="space-y-2">
                  <label htmlFor="jobTitle" className="block font-medium text-gray-700">
                    Job Title <span className="text-red-500">*</span>
                  </label>
                  <input data-ui="field"
                    type="text"
                    id="jobTitle"
                    placeholder="UX Designer"
                    value={jobTitle}
                    onChange={(e) => {
                      dispatch({ type: "SET_FIELD", field: "jobTitle", value: e.target.value })
                      if (errors.jobTitle) {
                        dispatch({ type: "SET_ERROR", field: "jobTitle", value: undefined })
                      }
                    }}
                    className={`w-full px-4 py-2 border rounded-lg outline-none ${errors.jobTitle ? "border-red-500 focus:border-red-500" : "border-gray-300 focus:border-indigo-500"
                      }`}
                    disabled={isSubmitting}
                  />
                  {errors.jobTitle && <p className="mt-1 text-sm text-red-500">{errors.jobTitle}</p>}
                </div>

                {/* Location Field */}
                <div className="space-y-2">
                  <label className="block font-medium text-gray-700">
                    Location <span className="font-normal text-gray-500">(Optional)</span> {/* <span className="text-red-500">*</span> */}
                  </label>
                  <Select
                    options={cityOptions}
                    value={selectedCity}
                    onChange={(value: any) => {
                      dispatch({ type: "SET_FIELD", field: "selectedCity", value: value as OptionType })
                      if (errors.location) {
                        dispatch({ type: "SET_ERROR", field: "location", value: undefined })
                      }
                    }}
                    placeholder="Select cities"
                    className="react-select-container"
                    classNamePrefix="react-select"
                    isDisabled={isSubmitting}
                    styles={{
                      multiValue: (base) => ({
                        ...base,
                        backgroundColor: "#E0E7FF",
                        borderRadius: "8px",
                        padding: "2px 4px",
                        gap: "3px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }),
                      multiValueLabel: (base) => ({
                        ...base,
                        color: "#4F46E5",
                      }),
                      multiValueRemove: (base) => ({
                        ...base,
                        color: "#4F46E5",
                        marginTop: "2px",
                        ":hover": {
                          backgroundColor: "none",
                        },
                      }),
                      control: (base, state) => ({
                        ...base,
                        borderColor: errors.location ? "#ef4444" : state.isFocused ? "#4F46E5" : "#d1d5db",
                      }),
                    }}
                  />
                  {/* {errors.location && <p className="mt-1 text-sm text-red-500">{errors.location}</p>} */}
                </div>

              </div>

              {/* Second Row - 2 fields side by side */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* No of Openings */}
                <div className="space-y-2">
                  <label htmlFor="noOfOpenings" className="block font-medium text-gray-700">
                    No. of Openings <span className="text-red-500">*</span>
                  </label>
                  <input data-ui="field"
                    type="number"
                    id="noOfOpenings"
                    placeholder="5"
                    min="1"
                    value={noOfOpenings}
                    onChange={(e) => {
                      dispatch({ type: "SET_FIELD", field: "noOfOpenings", value: e.target.value })
                      if (errors.noOfOpenings) {
                        dispatch({ type: "SET_ERROR", field: "noOfOpenings", value: undefined })
                      }
                    }}
                    className={`w-full px-4 py-2 border rounded-lg outline-none ${errors.noOfOpenings
                      ? "border-red-500 focus:border-red-500"
                      : "border-gray-300 focus:border-indigo-500"
                      }`}
                    disabled={isSubmitting}
                  />
                  {errors.noOfOpenings && <p className="mt-1 text-sm text-red-500">{errors.noOfOpenings}</p>}
                </div>

                {/* Budget */}
                <div className="space-y-2">
                  <label htmlFor="budget" className="block font-medium text-gray-700">
                    Budget <span className="text-red-500">*</span>
                  </label>
                  <input data-ui="field"
                    type="number"
                    id="budget"
                    placeholder="50000"
                    min="0"
                    value={budget}
                    onChange={(e) => {
                      dispatch({ type: "SET_FIELD", field: "budget", value: e.target.value })
                      if (errors.budget) {
                        dispatch({ type: "SET_ERROR", field: "budget", value: undefined })
                      }
                    }}
                    className={`w-full px-4 py-2 border rounded-lg outline-none ${errors.budget ? "border-red-500 focus:border-red-500" : "border-gray-300 focus:border-indigo-500"
                      }`}
                    disabled={isSubmitting}
                  />
                  {errors.budget && <p className="mt-1 text-sm text-red-500">{errors.budget}</p>}
                </div>
              </div>

              {/* Third Row - 2 fields side by side */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Recruiter */}
                <div className="space-y-2">
                  <label htmlFor="recruiter" className="block font-medium text-gray-700">
                    Recruiter <span className="text-red-500">*</span>
                  </label>
                  <input data-ui="field"
                    type="text"
                    id="recruiter"
                    placeholder="John Doe"
                    value={recruiter}
                    onChange={(e) => {
                      dispatch({ type: "SET_FIELD", field: "recruiter", value: e.target.value })
                      if (errors.recruiter) {
                        dispatch({ type: "SET_ERROR", field: "recruiter", value: undefined })
                      }
                    }}
                    className={`w-full px-4 py-2 border rounded-lg outline-none ${errors.recruiter
                      ? "border-red-500 focus:border-red-500"
                      : "border-gray-300 focus:border-indigo-500"
                      }`}
                    disabled={isSubmitting}
                  />
                  {errors.recruiter && <p className="mt-1 text-sm text-red-500">{errors.recruiter}</p>}
                </div>

                <div className="space-y-2">
                  <label htmlFor="hiringDueDate" className="block font-medium text-gray-700">
                    Hiring Due In <span className="text-red-500">*</span>
                  </label>
                  <input data-ui="field"
                    type="date"
                    id="hiringDueDate"
                    value={hiringDueDate}
                    onChange={(e) => {
                      dispatch({ type: "SET_FIELD", field: "hiringDueDate", value: e.target.value })
                      if (errors.hiringDueDate) {
                        dispatch({ type: "SET_ERROR", field: "hiringDueDate", value: undefined })
                      }
                    }}
                    className={`w-full px-4 py-2 border rounded-lg outline-none ${errors.hiringDueDate
                      ? "border-red-500 focus:border-red-500"
                      : "border-gray-300 focus:border-indigo-500"
                      }`}
                    disabled={isSubmitting}
                  />
                  {errors.hiringDueDate && <p className="mt-1 text-sm text-red-500">{errors.hiringDueDate}</p>}
                </div>
              </div>

              {/* Four Row - 2 fields side by side */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Recruiter */}
                <div className="space-y-2">
                  <label htmlFor="jobLinks" className="block font-medium text-gray-700">
                    Job Link's <span className="text-red-500">*</span>
                  </label>
                  <input data-ui="field"
                    type="url"
                    id="jobLinks"
                    placeholder="https://example.com/job"
                    value={jobLinks}
                    onChange={(e) => {
                      dispatch({ type: "SET_FIELD", field: "jobLinks", value: e.target.value })
                      if (errors.jobLinks) {
                        dispatch({ type: "SET_ERROR", field: "jobLinks", value: undefined })
                      }
                    }}
                    className={`w-full px-4 py-2 border rounded-lg outline-none ${errors.jobLinks
                      ? "border-red-500 focus:border-red-500"
                      : "border-gray-300 focus:border-indigo-500"
                      }`}
                    disabled={isSubmitting}
                  />
                  {errors.jobLinks && <p className="mt-1 text-sm text-red-500">{errors.jobLinks}</p>}
                </div>

                <div className="flex">
                  <div className="w-full space-y-2">
                    <label htmlFor="companyName" className="block font-medium text-gray-700">
                      Company Name <span className="text-red-500">*</span>
                    </label>
                    <input data-ui="field"
                      type="text"
                      id="companyName"
                      placeholder="Tech Solutions Inc."
                      value={companyName}
                      onChange={(e) => {
                        dispatch({ type: "SET_FIELD", field: "companyName", value: e.target.value })
                        if (errors.companyName) {
                          dispatch({ type: "SET_ERROR", field: "companyName", value: undefined })
                        }
                      }}
                      className={`w-full px-4 py-2 border rounded-lg outline-none ${errors.companyName
                        ? "border-red-500 focus:border-red-500"
                        : "border-gray-300 focus:border-indigo-500"
                        }`}
                      disabled={isSubmitting}
                    />
                    {errors.companyName && <p className="mt-1 text-sm text-red-500">{errors.companyName}</p>}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="block font-medium text-gray-700">
                    Work Mode <span className="text-red-500">*</span>
                  </label>
                  <Select
                    options={workMode}
                    value={selectedWorkMode}
                    onChange={(value: any) => {
                      dispatch({ type: "SET_FIELD", field: "selectedWorkMode", value: value as OptionType })
                      if (errors.workMode) {
                        dispatch({ type: "SET_ERROR", field: "workMode", value: undefined })
                      }
                    }}
                    placeholder="Select work mode"
                    className="react-select-container"
                    classNamePrefix="react-select"
                    isDisabled={isSubmitting}
                    styles={{
                      control: (base, state) => ({
                        ...base,
                        borderColor: errors.workMode ? "#ef4444" : state.isFocused ? "#4F46E5" : "#d1d5db",
                      }),
                    }}
                  />
                  {errors.workMode && <p className="mt-1 text-sm text-red-500">{errors.workMode}</p>}
                </div>
                <div className="space-y-2">
                  <label className="block font-medium text-gray-700">
                    Job Type <span className="text-red-500">*</span>
                  </label>
                  <Select
                    options={jobType}
                    value={selectedJobType}
                    onChange={(value: any) => {
                      dispatch({ type: "SET_FIELD", field: "selectedJobType", value: value as OptionType })
                      if (errors.jobType) {
                        dispatch({ type: "SET_ERROR", field: "jobType", value: undefined })
                      }
                    }}
                    placeholder="Select job type"
                    className="react-select-container"
                    classNamePrefix="react-select"
                    isDisabled={isSubmitting}
                    styles={{
                      control: (base, state) => ({
                        ...base,
                        borderColor: errors.jobType ? "#ef4444" : state.isFocused ? "#4F46E5" : "#d1d5db",
                      }),
                    }}
                  />
                  {errors.jobType && <p className="mt-1 text-sm text-red-500">{errors.jobType}</p>}
                </div>
              </div>


              <div className="grid items-end grid-cols-1 gap-4 md:grid-cols-2">

                <div className="space-y-2">
                  <label className="block font-medium text-gray-700">
                    Hiring Flow <span className="text-red-500">*</span>
                  </label>
                  <Select
                    options={hiringFlowOptions}
                    value={selectedHiringFlow}
                    onChange={(value: any) => {
                      dispatch({ type: "SET_FIELD", field: "selectedHiringFlow", value: value as OptionType })
                      if (errors.hiringFlow) {
                        dispatch({ type: "SET_ERROR", field: "hiringFlow", value: undefined })
                      }
                    }}
                    placeholder="Select hiring flow"
                    className="react-select-container"
                    classNamePrefix="react-select"
                    isDisabled={isSubmitting}
                    styles={{
                      control: (base, state) => ({
                        ...base,
                        borderColor: errors.hiringFlow ? "#ef4444" : state.isFocused ? "#4F46E5" : "#d1d5db",
                      }),
                    }}
                  />
                  {errors.hiringFlow && <p className="mt-1 text-sm text-red-500">{errors.hiringFlow}</p>}
                </div>
                <div className="space-y-2">
                  <label className="block font-medium text-gray-700">
                    Status <span className="text-red-500">*</span>
                  </label>
                  <Select
                    options={fStatus}
                    value={status}
                    onChange={(value: any) => {
                      dispatch({ type: "SET_FIELD", field: "status", value: value as OptionType })
                      if (errors.status) {
                        dispatch({ type: "SET_ERROR", field: "status", value: undefined })
                      }
                    }}
                    placeholder="Select status"
                    className="react-select-container"
                    classNamePrefix="react-select"
                    isDisabled={isSubmitting}
                    styles={{
                      control: (base, state) => ({
                        ...base,
                        borderColor: errors.status ? "#ef4444" : state.isFocused ? "#4F46E5" : "#d1d5db",
                      }),
                    }}
                  />
                  {errors.status && <p className="mt-1 text-sm text-red-500">{errors.status}</p>}
                </div>
              </div>
              <div className="grid items-end grid-cols-1 gap-4 md:grid-cols-2">
                <div></div>

                <div className="flex items-center justify-end gap-2 py-2 ml-1 ">
                  <Checkbox
                    checked={checked}
                    onCheckedChange={handleToggle}
                    disabled={isSubmitting}
                    className={`${checked ? "bg-[#4F46E5] text-white" : "border-[#E3E2E2]"
                      } w-6 h-6 rounded-md flex items-center justify-center`}
                  />
                  <label htmlFor="priority" className="text-gray-700">
                    Mark as priority
                  </label>
                </div>

              </div>
            </div>



            {/* Job Description */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block font-medium">
                  Job Description  <span className="text-red-500">*</span>
                </label>
                <button data-ui="button"
                  className="text-[#5F65FA] text-base disabled:opacity-50"
                  onClick={() => dispatch({ type: "TOGGLE", field: "isTemplateOpen" })}
                  disabled={isSubmitting}
                >
                  Pick from template
                </button>
              </div>

              <CreateTemplate
                isTemplateOpen={isTemplateOpen}
                setIsTemplateOpen={() => dispatch({ type: "TOGGLE", field: "isTemplateOpen" })}
                isTemplateCreate={isTemplateCreate}
                setIsTemplateCreate={() => dispatch({ type: "TOGGLE", field: "isTemplateCreate" })}
                successModal={successModal}
                setSuccessModal={() => dispatch({ type: "SET_FIELD", field: "successModal", value: false })}
                onTemplateSelect={handleTemplateSelect} // Pass the callback function
              />


              <div className={`${errors.jobDescription ? "border border-red-500 rounded-lg" : ""}`}>
                <Editor
                  value={jobDescription}
                  onChange={(data: string) => {
                    dispatch({ type: "SET_FIELD", field: "jobDescription", value: data })
                    if (errors.jobDescription) {
                      dispatch({ type: "SET_ERROR", field: "jobDescription", value: undefined })
                    }
                  }}
                  disabled={isSubmitting}
                />
              </div>
              {errors.jobDescription && <p className="mt-1 text-sm text-red-500">{errors.jobDescription}</p>}

              <style jsx global>{`
                .ck-editor__editable_inline {
                  height: 250px;
                  overflow-y: auto;
                }
              `}</style>
              <div className="relative">
                {isOpen && (
                  <motion.input
                    initial={{ opacity: 0, x: 0 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 0 }}
                    transition={{ duration: 0.3 }}
                    type="text"
                    placeholder="Ask AI"
                    className="px-4 py-2 rounded-full border border-[#88C3F3] w-96 text-[#88C3F3] placeholder:text-[#88C3F3] outline-none absolute bottom-5 right-20"
                    disabled={isSubmitting}
                  />
                )}

                <motion.div
                  initial={false}
                  animate={{ rotate: isOpen ? 180 : 0 }}
                  transition={{ duration: 0.5 }}
                  className="absolute right-5 bottom-5"
                >
                  <Image
                    src="/img/AskAi.svg"
                    alt="AskAi"
                    width={60}
                    height={60}
                    className={`border rounded-full cursor-pointer w-fit h-fit ${isSubmitting ? "opacity-50 cursor-not-allowed" : ""
                      }`}
                    onClick={() => {
                      if (!isSubmitting) {
                        dispatch({ type: "TOGGLE", field: "isOpen" })
                      }
                    }}
                  />
                </motion.div>
              </div>
            </div>
          </div>


          {/* Guidelines card - takes 1/3 of the screen on desktop */}
          <div className="lg:col-span-1">
            <DoList dosList={jobOpeningDosList} dontsList={jobOpeningDontsList} color="bg-[#E0E7FF]" />
          </div>
        </div>
      </div>

      {/* Full screen loader */}
      <Loader isLoading={isSubmitting} />
    </div>
  )
}

export default NewJobPosting
