"use client"

import type React from "react"
import HvModal from "../rms-hv/HvModal"
import { HvIcon } from "@/features/hv/HvIcon"


interface FeedbackDetailsModalProps {
  isModel: boolean
  setIsModel: React.Dispatch<React.SetStateAction<boolean>>
  feedbackData: any // The filtered single feedback object
  isLoading: boolean
  candidateName?: string
}

const FeedbackDetailsModal = ({ isModel, setIsModel, feedbackData, isLoading, candidateName }: FeedbackDetailsModalProps) => {
  const formatDisplayValue = (key: string, value: any) => {
    if (value === null || value === undefined || value === "") {
      return "N/A"
    }
    if (key === "date") {
      try {
        return new Date(value).toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      } catch (e) {
        return String(value)
      }
    }
    if (key === "time") {
      try {
        // Assuming time is stored as "HH:MM" or similar, or a Date object
        if (value instanceof Date) {
          return value.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true })
        }
        // If it's a string like "15:53", format it
        const [hours, minutes] = value.split(":")
        const date = new Date()
        date.setHours(Number.parseInt(hours, 10))
        date.setMinutes(Number.parseInt(minutes, 10))
        return date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true })
      } catch (e) {
        return String(value)
      }
    }
    if (key === "level") {
      return `L${value}` // Format level as L1, L2, etc.
    }
    return String(value)
  }

  const displayFields = [
    { label: "Job ID", key: "jobId" },
    { label: "Interviewer Name", key: "interviewerName" },
    { label: "Date", key: "date" },
    { label: "Time", key: "time" },
    { label: "Interview Mode", key: "interviewMode" },
    { label: "Overall Rating", key: "overallRating" },
    { label: "Final Recommendation", key: "finalRecommendation" },
    { label: "Level", key: "level" },
    { label: "Candidate Name", key: "candidateNameForDisplay" },
  ]

  return (
    // Prototype "Feedback Details" modal (new screens/interview-detail.html #fbView).
    <HvModal open={isModel} onClose={() => setIsModel(false)} title="Feedback Details" icon="eye"
      footer={<button type="button" className="btn" onClick={() => setIsModel(false)}>Close</button>}>
      {isLoading ? (
        <div className="empty"><HvIcon name="clock" />Loading...</div>
      ) : feedbackData ? (
        <div className="kv2" style={{ gridTemplateColumns: "1fr 1fr" }}>
          {displayFields.map((field) => (
            <div key={field.key}>
              <small>{field.label}</small>
              <b>
                {field.key === "candidateNameForDisplay"
                  ? formatDisplayValue(field.key, candidateName)
                  : formatDisplayValue(field.key, feedbackData[field.key])}
              </b>
            </div>
          ))}
          <div style={{ gridColumn: "1/-1" }}>
            <small>Description</small>
            {feedbackData.description ? (
              <div style={{ fontSize: 13, lineHeight: 1.7, color: "#475467" }} dangerouslySetInnerHTML={{ __html: feedbackData.description }} />
            ) : (
              <p style={{ fontStyle: "italic", color: "var(--muted)" }}>No description available.</p>
            )}
          </div>
        </div>
      ) : (
        <div className="empty"><HvIcon name="star" />No feedback available for this level.</div>
      )}
    </HvModal>
  )
}

export default FeedbackDetailsModal
