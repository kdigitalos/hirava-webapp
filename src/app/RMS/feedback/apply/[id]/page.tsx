'use client' // if using Next.js App Router

import React, { useState } from 'react'
import { feedBack } from '@/constants/SelectionData'
import { useCreateFeedbackMutation, useUpdateFeedbackMutation } from '@/redux/services/feedbackApi'
import { toast } from 'react-toastify'
import SelectionFields from '@/components/common/SelectionFields'
import RichTextEditor from '@/components/job-openings/RichTextEditor'
import Loader from '@/components/Loader'
import { useParams, useRouter } from 'next/navigation'
import { decodeBase64 } from '@/components/CommonData'
import styles from '@/components/rms-hv/fields.module.css'



const FeedbackPage = () => {
    const params: any = useParams();
    const id = params?.id && decodeURIComponent(params?.id)
    const [formData, setFormData] = useState<{ [key: string]: any }>({})
    const [errors, setErrors] = useState<{ [key: string]: string }>({})
    const [isEditMode, setIsEditMode] = useState(false)
    const [createFeedback, { isLoading: isCreating }] = useCreateFeedbackMutation()
    const [updateFeedback, { isLoading: isUpdating }] = useUpdateFeedbackMutation()
    const router = useRouter()

    const decoded = decodeBase64(id);
    const data: any = JSON.parse(decoded)

    const handleChange = (name: string, value: any) => {
        setFormData((prev) => ({ ...prev, [name]: value }))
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
                    (typeof value === "object" && "value" in value && value.value === "")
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
        if (!validateForm()) return

        try {
            const levelMatch = data?.interviewLevel
            const numericLevel = levelMatch ? Number(levelMatch[1]) : null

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

            await createFeedback(payload).unwrap()
            router.push('/RMS/feedback/apply')
            toast.success("Feedback submitted successfully!")

        } catch (err: any) {
            toast.error(err?.data?.message || "Error submitting feedback")
        }
    }

    const isLoading = isCreating || isUpdating

    return (
        // Same fields, validation and submit as before, in the prototype form layout.
        <div className="hv" data-page="feedback">
            <div className="ph">
                <div><h1>Feedback</h1></div>
                <div className="actions">
                    <button type="button" className="btn primary" disabled={isLoading} onClick={handleSubmit}>
                        {isEditMode ? "Update" : "Submit"}
                    </button>
                </div>
            </div>
            <section className="card">
                <div className={`form three ${styles.fields}`}>
                    {feedBack?.filter((field) => field.isChecked)?.map((field) => {
                        let fieldValue = formData[field.name]
                        if (field.name === "jobId") fieldValue = data?.jobId || ""
                        else if (field.name === "candidateName") fieldValue = data?.candidateName || ""
                        else if (field.name === "level") {
                            const levelMatch = data?.interviewLevel
                            fieldValue = levelMatch ? levelMatch : ""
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
                                        ["date", "select", "multiSelect"].includes(field.type) ? e
                                            : field.type === "file" ? e.target.files[0]
                                                : e.target.value
                                    handleChange(field.name, valueToSet)
                                }}
                            />
                        )
                    })}
                    <div className="f full">
                        <label>Description</label>
                        <RichTextEditor
                            value={formData.description || ""}
                            onChange={(val) => handleChange("description", val)}
                        />
                        {errors.description && <span style={{ color: "var(--red)", fontSize: 11.5 }}>{errors.description}</span>}
                    </div>
                </div>
            </section>

            <Loader isLoading={isLoading} />
        </div>
    )
}

export default FeedbackPage
