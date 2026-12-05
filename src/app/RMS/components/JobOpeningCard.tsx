"use client"

import type React from "react"
import { useState } from "react"
import { Plus, X } from "lucide-react"
import JobDetails from "../components/common/JobDetails"
import dynamic from "next/dynamic"


// Dynamically import the Editor component with SSR disabled
const Editor = dynamic(() => import("../components/job-openings/RichTextEditor"), {
  loading: () => <p>Loading editor...</p>,
  ssr: false,
})


interface JobData {
  jobTitle: string
  companyName: string
  jobId: string
  jobDescription: string
  jobLink: string
  budget: number
  noOfOpenings: number
  location: string
  recruiter: string
  requiredSkills: string[]
  hiringDueDate: string
  hiringFlow: string 
}


interface JobOpeningCardProps {
  isEdit: boolean
  jobStatus: any
  setJobStatus: React.Dispatch<React.SetStateAction<any>>
  jobInfoFields: any[]
  jobData: JobData
  updateJobField: (fieldName: string, value: any) => void
}

const JobOpeningCard: React.FC<JobOpeningCardProps> = ({
  isEdit,
  jobStatus,
  setJobStatus,
  jobInfoFields,
  jobData,
  updateJobField,
}) => {
  const [newSkill, setNewSkill] = useState<string>("")

  const handelOnStatus = (name: string, value: boolean) => {
    setJobStatus({ ...jobStatus, [name]: value })
  }

  const handleAddSkill = () => {
    if (newSkill.trim()) {
      updateJobField("requiredSkills", [...jobData?.requiredSkills, newSkill?.trim()])
      setNewSkill("")
    }
  }

  const handleRemoveSkill = (skillToRemove: string) => {
    const updatedSkills = jobData?.requiredSkills?.filter((skill) => skill !== skillToRemove)
    updateJobField("requiredSkills", updatedSkills)
  }

  const handleFieldChange = (fieldName: string, value: any) => {
    // Map field names to jobData properties
    const fieldMapping: { [key: string]: string } = {
      jobid: "jobId",
      companyname: "companyName",
      jobtitle: "jobTitle",
      recruiter: "recruiter",
      noofopenings: "noOfOpenings",
      budget: "budget",
      joblink: "jobLink",
      location: "location",
      duedate: "hiringDueDate",
      hiringflow: "hiringFlow",
    }
    const mappedFieldName = fieldMapping[fieldName] || fieldName

    // Handle special cases
    if (fieldName === "location") {
      // Convert comma-separated string to array
      const locationArray = typeof value === "string" ? value?.split(",").map((loc) => loc?.trim()) : value
      updateJobField(mappedFieldName, locationArray)
    } else if (fieldName === "noofopenings" || fieldName === "budget") {
      // Convert to number
      updateJobField(mappedFieldName, Number(value) || 0)
    } else {
      updateJobField(mappedFieldName, value)
    }
  }

  return (
    <div className="bg-white p-6 rounded-[30px]">
      {/* Header */}
      <div className="pb-4 mb-4 border-b">
        <div className="flex flex-col gap-1.5">
          <h2 data-ui="section-title" className="text-lg font-semibold text-[#242424]">Job Opening Details</h2>
          <div className="flex items-center">
            <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E] mr-2"></span>
            <span className="text-xs text-gray-600">Active</span>
          </div>
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-[#545151]">
        {jobInfoFields?.map((field: any, index: number) => (
          <JobDetails
            key={index}
            jobDetails={field}
            isEdit={isEdit}
            disabledData={jobStatus}
            handelOnStatus={handelOnStatus}
            onFieldChange={handleFieldChange}
          />
        ))}
      </div>

      {/* Description */}
      <div className="pt-4 mt-6 mb-4 border-t">
        <div className="flex items-center justify-between mb-2">
          <p className="text-base font-semibold text-[#242424]">Job Description</p>
        </div>

        {/* {isEdit ? (
          <textarea
            value={jobData.jobDescription || ""}
            onChange={(e) => updateJobField("jobDescription", e.target.value)}
            rows={5}
            className="w-full border rounded-lg p-3 text-sm text-[#545151]"
            placeholder="Enter job description..."
          />
        ) : (
          <div
            className="text-[#545151] leading-relaxed whitespace-pre-wrap"
            dangerouslySetInnerHTML={{ __html: jobData.jobDescription || "<p>No description available.</p>" }}
          />
        )} */}
        {isEdit ? (
          <div className="border border-gray-300 rounded-lg">
            <Editor
              value={jobData?.jobDescription || ""}
              onChange={(data: string) => {
                updateJobField("jobDescription", data)
              }}
              disabled={false}
            />
          </div>
        ) : (
          <div>
            {jobData?.jobDescription ? (
              <div
                className="text-[#545151] leading-relaxed prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{ __html: jobData?.jobDescription }}
              />
            ) : (
              <p className="text-gray-500 italic">No description available.</p>
            )}
          </div>
        )}

        {/* CKEditor Styles */}
        <style jsx global>{`
          .ck-editor__editable_inline {
            height: 250px;
            overflow-y: auto;
          }
          .ck-editor__main {
            border-radius: 0 0 8px 8px;
          }
          .ck-toolbar {
            border-radius: 8px 8px 0 0;
          }
        `}</style>
      </div>

      {/* Skills */}
      <div className="pt-4 border-t">
        <p className="text-base font-semibold text-[#242424] mb-2">Required Skills</p>
        {/* Skills Display */}
        <div className="flex flex-wrap gap-2 mb-4">
          {jobData?.requiredSkills?.length > 0 ? (
            jobData?.requiredSkills.map((skill, index) => (
              <div
                key={index}
                className="relative group bg-gradient-to-r from-blue-50 to-indigo-50 border border-indigo-200 rounded-full px-3 py-1.5 flex items-center gap-2"
              >
                <span className="text-sm font-medium text-indigo-700">{skill}</span>
                {isEdit && (
                  <button data-ui="button"
                    className="text-indigo-400 hover:text-red-500 transition-colors duration-200 p-0.5 rounded-full hover:bg-red-50"
                    onClick={() => handleRemoveSkill(skill)}
                    title="Remove skill"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            ))
          ) : (
            <div className="text-sm italic text-gray-500 bg-gray-50 rounded-lg px-4 py-3 border-2 border-dashed border-gray-200">
              No skills listed yet. {isEdit && "Add some skills below!"}
            </div>
          )}
        </div>


        {isEdit && (
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <div className="flex gap-3">
              <input data-ui="field"
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                placeholder="Enter a new skill (e.g., React, Node.js, Python)"
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    handleAddSkill()
                  }
                }}
              />
              <button data-ui="button" data-variant="primary"
                onClick={handleAddSkill}
                disabled={!newSkill.trim()}
                className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-lg px-4 py-2 text-sm font-medium transition-colors duration-200"
              >
                <Plus size={16} />
                Add Skill
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default JobOpeningCard
