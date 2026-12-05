import React, { useEffect, useState } from 'react'
import HvModal from '../rms-hv/HvModal';
import styles from '../rms-hv/fields.module.css';

import SelectionFields from '../common/SelectionFields';
import { feedBack } from '@/constants/SelectionData';
import RichTextEditor from '../job-openings/RichTextEditor';
import { useCreateInterviewScheduleMutation } from '@/redux/services/interviewScheduleApi';
import { toast } from 'react-toastify';
import { useCreateFeedbackMutation, useUpdateFeedbackMutation } from '@/redux/services/feedbackApi';
import Loader from '../Loader';

interface ModalProps {
    isModel: boolean
    setIsModel: React.Dispatch<React.SetStateAction<boolean>>
    refetch: any
    refetchFeedbackList: any
    data: any // Contains jobId, candidateId, id (for interviewId), candidateName, jobTitle
    interviewLevel: string // New prop to receive the interview level string (e.g., "L2 Technical Interview")
    initialFeedbackData?: any
}

const FeedbackModal = ({ isModel, setIsModel, refetch, refetchFeedbackList, data, interviewLevel, initialFeedbackData }: ModalProps) => {
    const [formData, setFormData] = useState<{ [key: string]: any }>({});
    const [errors, setErrors] = useState<{ [key: string]: string }>({});
    const [isEditMode, setIsEditMode] = useState(false)
    const [createFeedback, { isLoading: isCreating }] = useCreateFeedbackMutation()
    const [updateFeedback, { isLoading: isUpdating }] = useUpdateFeedbackMutation()

    // Populate initial form data from props
    useEffect(() => {
        if (isModel) {
            const initialData: { [key: string]: any } = {}
            if (initialFeedbackData && initialFeedbackData.id) {
                setIsEditMode(true)
                feedBack.forEach((field) => {
                    if (initialFeedbackData[field.name] !== undefined) {
                        if (field.type === "date") {
                            if (
                                field.name === "time" ||
                                field.name === "availableTimeP" ||
                                field.name === "availableTime" ||
                                field.name === "interviewTime"
                            ) {
                                // Handle time fields (e.g., "17:15" or "05:15 PM")
                                try {
                                    const timeString = initialFeedbackData[field.name]
                                    let dateValue: Date | null = null
                                    if (timeString) {
                                        const tempDate = new Date() // Use current date for time parsing
                                        tempDate.setHours(0, 0, 0, 0) // Reset to start of day

                                        // Attempt to parse "HH:mm AM/PM" first
                                        const ampmMatch = timeString.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i)
                                        if (ampmMatch) {
                                            let hours = Number.parseInt(ampmMatch[1], 10)
                                            const minutes = Number.parseInt(ampmMatch[2], 10)
                                            const ampm = ampmMatch[3].toUpperCase()

                                            if (ampm === "PM" && hours < 12) {
                                                hours += 12
                                            } else if (ampm === "AM" && hours === 12) {
                                                // 12 AM (midnight) is 0 hours
                                                hours = 0
                                            }
                                            tempDate.setHours(hours, minutes, 0, 0)
                                            dateValue = tempDate
                                        } else {
                                            // Fallback to "HH:mm" (24-hour) format
                                            const [hours, minutes] = timeString.split(":").map(Number)
                                            if (!isNaN(hours) && !isNaN(minutes)) {
                                                tempDate.setHours(hours, minutes, 0, 0)
                                                dateValue = tempDate
                                            }
                                        }
                                    }

                                    if (dateValue && !Number.isNaN(dateValue.getTime())) {
                                        initialData[field.name] = dateValue
                                    } else {
                                        initialData[field.name] = null
                                    }
                                } catch (e) {
                                    console.error("Error parsing time string:", initialFeedbackData[field.name], e)
                                    initialData[field.name] = null
                                }
                            } else {
                                // Handle full date fields
                                try {
                                    const dateValue = new Date(initialFeedbackData[field.name])
                                    if (!Number.isNaN(dateValue.getTime())) {
                                        initialData[field.name] = dateValue
                                    } else {
                                        initialData[field.name] = null
                                    }
                                } catch (e) {
                                    initialData[field.name] = null
                                }
                            }
                        } else if (field.type === "select" && initialFeedbackData[field.name] !== undefined && field.options) {
                            const selectedOption = field.options.find(
                                (option) => String(option.value) === String(initialFeedbackData[field.name]),
                            )
                            initialData[field.name] = selectedOption || ""
                        } else {
                            initialData[field.name] = initialFeedbackData[field.name]
                        }
                    }
                })
                initialData.description = initialFeedbackData.description || ""
            } else {
                setIsEditMode(false)
                // For new creation, populate read-only fields from `data` prop
                initialData.jobId = data.jobId || ""
                initialData.candidateName = data.candidateName || ""
                const levelMatch = interviewLevel.match(/L(\d+)/)
                initialData.level = levelMatch ? levelMatch[0] : ""
                // Initialize other fields as empty for new creation
                feedBack.forEach((field) => {
                    if (
                        field.name !== "jobId" &&
                        field.name !== "candidateName" &&
                        field.name !== "level" &&
                        !initialData[field.name]
                    ) {
                        initialData[field.name] = ""
                    }
                })
                initialData.description = ""
            }
            setFormData(initialData)
            setErrors({})
        }
    }, [isModel, data, interviewLevel, initialFeedbackData])


    const handleChange = (name: string, value: any) => {
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }))
        setErrors({ ...errors, [name]: "" })
    }

    const validateForm = () => {
        const newErrors: { [key: string]: string } = {}
        feedBack
            .filter((field) => field.isChecked && field.mandator)
            .forEach((field) => {
                const value = formData[field.name]
                if (
                    value === undefined ||
                    value === null ||
                    (typeof value === "string" && value.trim() === "") ||
                    (Array.isArray(value) && value.length === 0) ||
                    (typeof value === "object" && value !== null && "value" in value && value.value === "")
                ) {
                    newErrors[field.name] = `${field.label || field.name} is required`
                }
                if (field.type === "email" && value) {
                    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
                    if (!emailRegex.test(value)) {
                        newErrors[field.name] = `${field.label || field.name} must be a valid email`
                    }
                }
            })
        if (!formData.description || formData.description.trim() === "" || formData.description === "<p><br></p>") {
            newErrors.description = "Description content is required"
        }
        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleSubmit = async () => {
        if (isCreating || isUpdating || !validateForm()) return

        try {
            const levelMatch = interviewLevel.match(/L(\d+)/)
            const numericLevel = levelMatch ? Number.parseInt(levelMatch[1], 10) : null

            const payload = {
                jobId: data?.jobId,
                candidateId: data?.candidateId,
                interviewId: data?.id,
                interviewerName: formData.interviewerName,
                date: formData.date ? new Date(formData.date).toISOString() : undefined,
                time:
                    formData.time instanceof Date
                        ? formData.time.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false })
                        : formData.time,
                interviewMode: formData.interviewMode?.value || formData.interviewMode,
                overallRating: formData.overallRating?.value || formData.overallRating,
                finalRecommendation: formData.finalRecommendation?.value || formData.finalRecommendation,
                description: formData.description,
                level: numericLevel,
            }

            if (isEditMode && initialFeedbackData?.id) {
                await updateFeedback({ id: initialFeedbackData.id, data: payload }).unwrap()
                toast.success("Feedback updated successfully!")
            } else {
                await createFeedback(payload).unwrap()
                toast.success("Feedback submitted successfully!")
            }
            refetch()
            refetchFeedbackList()
            setIsModel(false) // Close modal after successful submission
            setFormData({}) // Clear form data on close
            setErrors({}) // Clear errors on close
        } catch (err: any) {
            console.error("Error submitting feedback:", err)
            toast.error(err?.data?.detail || err?.data?.message || "Error submitting feedback")
        }
    }

    const isLoading = isCreating || isUpdating

    return (
        <>
            {/* Prototype "Feedback" modal (new screens/interview-detail.html #fbForm); same fields, validation, Close and Save/Update. */}
            <HvModal open={isModel} onClose={() => setIsModel(false)} title="Feedback" icon="star" width={760}
                footer={<>
                    <button type="button" className="btn" disabled={isLoading} onClick={() => { setIsModel(false); setFormData({}); setErrors({}) }}>Close</button>
                    <button type="button" className="btn primary" disabled={isLoading} onClick={handleSubmit}>{isEditMode ? "Update" : "Save"}</button>
                </>}>
                <div className={`form ${styles.fields}`}>
                    {feedBack?.length > 0 &&
                        feedBack
                            ?.filter((field) => field.isChecked)
                            ?.map((field) => {
                                let fieldValue = formData[field.name]

                                // Read-only fields (jobId, candidateName, level) always come from the interview, not the saved feedback.
                                if (field.name === "jobId") {
                                    fieldValue = data?.jobId || ""
                                } else if (field.name === "candidateName") {
                                    fieldValue = data?.candidateName || ""
                                } else if (field.name === "level") {
                                    const levelMatch = interviewLevel.match(/L(\d+)/)
                                    fieldValue = levelMatch ? levelMatch[0] : ""
                                }

                                return (
                                    <SelectionFields
                                        key={field.name}
                                        label={field.label}
                                        name={field.name}
                                        type={field.type}
                                        disabled={field.disabled || field.isReadOnly}
                                        error={errors[field.name] || ""}
                                        value={fieldValue}
                                        placeholder={field.placeholder}
                                        options={field.options}
                                        onChange={(e: any) => {
                                            const valueToSet =
                                                field.type === "date" ||
                                                    field.type === "select" ||
                                                    field.type === "multiSelect"
                                                    ? e
                                                    : field.type === "file"
                                                        ? e.target.files[0]
                                                        : e.target.value
                                            handleChange(field.name, valueToSet)
                                        }}
                                    />
                                )
                            })}
                    <div className="f full">
                        <label>Description</label>
                        <RichTextEditor
                            value={formData?.description || ""}
                            onChange={(data) => handleChange("description", data)}
                        />
                        {errors.description && <span style={{ color: "var(--red)", fontSize: 11.5 }}>{errors.description}</span>}
                    </div>
                </div>
            </HvModal>
            <Loader isLoading={isLoading} />
        </>
    )
}

export default FeedbackModal