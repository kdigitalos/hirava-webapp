'use client';
import { ReviewerPicker, feedbackDeadline, interviewStart } from "@/features/jobs/ReviewerPicker";
// import { ChevronLeft } from 'lucide-react';
import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { HvIcon } from '@/features/hv/HvIcon';
import styles from './create.module.css';
import { createInterview } from '@/constants/SelectionData';
import { useAppSelector } from '@/redux/store';
// import { countHandler } from '@/redux/slice/jobPostingSlice';
import SelectionFields from '@/components/common/SelectionFields';
import PrivateLayout from '@/components/Layout/PrivateLayout';
import { useRouter, useSearchParams } from 'next/navigation';
import { InterviewEmailEditor } from "@/features/jobs/InterviewEmailEditor";
import { useGetCandidateNamesQuery, useGetDropJobQuery } from '@/redux/services/candidatesApi';
import { useCreateInterviewMutation } from '@/redux/services/interviewApi';
import { toast } from 'react-toastify';
import { useSendEmailScheduleMutation } from '@/redux/services/sendEmailApi';

function CreateInterviewPage() {
    const [formData, setFormData] = useState<{ [key: string]: any }>({});
    console.log("🚀 ~ CreateInterviewPage ~ formData:", formData, formData?.candidateId?.value)
    const [errors, setErrors] = useState<{ [key: string]: string }>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    // Shown on the page: toasts are not mounted on RMS screens, so failures must be visible inline.
    const [submitError, setSubmitError] = useState('');
    const [emailWarning, setEmailWarning] = useState(false);
    const [jobIdSelect, setJobIdSelect] = useState(true);
    const [candidateIdSelect, setcandidateIdSelect] = useState(true);
    const router = useRouter()
    const { jobData } = useAppSelector((store) => store?.editFieldData);
    const searchParams = useSearchParams()
    const jobId = searchParams.get("jobId")
    const candidateId = searchParams.get("candidateId")

    const { data: getJobList, isLoading } = useGetDropJobQuery()
    const { data: candidateNames, isLoading: candidateNamesLoading, isError: candidateNamesError } =
        useGetCandidateNamesQuery(formData?.jobId?.value, {
            skip: !formData?.jobId?.value,
        });
    console.log("🚀 ~ CreateInterviewPage ~ candidateNames:", candidateNames)

    const emailId = candidateNames?.data?.find((i: any) => i?.id === formData?.candidateId?.value)
    console.log("🚀 ~ CreateInterviewPage ~ emailId:", emailId)

    const candidateOption = candidateNames?.data?.map((item: { candidateName: string, id: number }) => {
        return {
            label: item?.candidateName,
            value: item?.id
        }
    })

    const jobListOption = getJobList?.data?.map((item: { jobId: string, id: number }) => {
        return {
            label: item?.jobId,
            value: item?.id
        }
    })

    const jobValue = jobListOption?.find((item: any) => String(item?.value) === String(jobId));

    useEffect(() => {
        if (jobValue && formData.jobId !== jobValue && jobIdSelect) {
            const cvalue = getJobList?.data?.find((item: any) => item?.id === jobValue?.value)?.companyName
            setFormData((prev) => ({ ...prev, jobId: jobValue, companyName: cvalue }));
            setJobIdSelect(false)
        }
    }, [jobValue]);

    const candidateValue = candidateOption?.find((item: any) => String(item?.value) === String(candidateId));
    useEffect(() => {
        if (jobValue && formData.candidateId !== candidateValue && candidateIdSelect) {
            setFormData((prev) => ({ ...prev, candidateId: candidateValue }));
            setcandidateIdSelect(false)
        }
    }, [candidateValue]);


    const [createInterviewMutation, { isLoading: isCreating }] = useCreateInterviewMutation();
    const [sendEmailMutation, { isLoading: isSending }] = useSendEmailScheduleMutation();

    const displayDate = (value: unknown, time = false) => value instanceof Date && !Number.isNaN(value.getTime())
        ? value.toLocaleString("en-GB", time ? { hour: "2-digit", minute: "2-digit", hour12: true } : { day: "numeric", month: "long", year: "numeric" }) : String(value || "");
    const emailContext = {
        candidate_id: Number(formData.candidateId?.value || formData.candidateId),
        job_id: Number(formData.jobId?.value || formData.jobId),
        company: String(formData.companyName || ""),
        date: displayDate(formData.interviewDate), time: displayDate(formData.interviewTime, true),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        duration: String(formData.duration || ""), platform: String(formData.meetingPlatform || ""),
        interview_type: String(formData.interviewType?.value || formData.interviewType || ""),
    };

    const handleChange = (name: string, value: any) => {
        if (name === "jobId") {
            const cvalue = getJobList?.data?.find((item: any) => item?.id === value?.value)?.companyName
            setFormData((prev) => ({
                ...prev,
                ["companyName"]: cvalue
            }));
        }

        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));
        if (errors[name]) {
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[name];
                return newErrors;
            });
        }
    };

    const validateForm = () => {
        const newErrors: { [key: string]: string } = {};

        createInterview
            .filter(field => field.isChecked && field.mandator && field.name !== 'panelMembers')
            .forEach(field => {
                const value = formData[field.name];
                if (
                    value === undefined ||
                    value === null ||
                    (typeof value === 'string' && value.trim() === '') ||
                    (Array.isArray(value) && value.length === 0)
                ) {
                    newErrors[field.name] = `${field.label || field.name} is required`;
                }
                // Email format validation
                if (field.type === 'email' && value) {
                    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                    if (!emailRegex.test(value)) {
                        newErrors[field.name] = `${field.label || field.name} must be a valid email`;
                    }
                }
            });

        // The invitation text is optional: a standard invitation is written from the interview details when left empty.

        if (!formData.reviewer_ids?.length) newErrors.panelMembers = 'Select at least one interviewer';
        const minutes = String(formData.duration ?? '').trim();
        if (minutes && !/^\d{1,3}$/.test(minutes)) newErrors.duration = 'Enter the duration in minutes, for example 45';
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const formatDateForRedux = (val: any) => {
        if (val instanceof Date) {
            return val.toISOString();
        }
        return val;
    };

    // Standard invitation used when the recruiter does not write their own.
    const defaultInvitation = () => {
        const name = formData?.candidateId?.label || 'Candidate';
        const when = [formData?.interviewDate ? new Date(formData.interviewDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '',
            formData?.interviewTime ? new Date(formData.interviewTime).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : ''].filter(Boolean).join(' at ');
        const how = [formData?.duration ? `${formData.duration} minutes` : '', formData?.meetingPlatform].filter(Boolean).join(', ');
        return `<p>Dear ${name},</p><p>Your interview with ${formData?.companyName || 'our team'} is scheduled${when ? ` on ${when}` : ''}${how ? ` (${how})` : ''}.</p><p>We look forward to speaking with you.</p><p>Regards,<br/>Hiring team</p>`;
    };

    const handleCreateInterview = async () => {
        setSubmitError('');
        if (!validateForm()) { setSubmitError('Fix the highlighted fields and try again.'); return; }
        setIsSubmitting(true);
        try {
            const { jobId, candidateId, interviewType, ...otherFields } = formData;
            const payload = {
                jobId: jobId?.value || jobId,
                candidateId: candidateId?.value || candidateId,
                candidateName: candidateId?.label || candidateId,
                interviewType: interviewType?.value || interviewType,
                ...otherFields,
                starts_at: interviewStart(formData.interviewDate, formData.interviewTime),
                feedback_due_at: feedbackDeadline(formData.interviewDate, formData.interviewTime),
                interviewDate: formatDateForRedux(formData?.interviewDate),
                interviewTime: formatDateForRedux(formData?.interviewTime),
            };
            await createInterviewMutation(payload).unwrap();

            try {
                const emailData = {
                    companyName: formData?.companyName,
                    duration: formData?.duration,
                    emailDes: formData?.email?.trim() ? formData.email : defaultInvitation(),
                    interviewDate: formatDateForRedux(formData?.interviewDate),
                    interviewTime: formatDateForRedux(formData?.interviewTime),
                    interviewType: formData?.interviewType?.label || formData?.interviewType,
                    meetingPlatform: formData?.meetingPlatform,
                    panelMembers: formData?.panelMembers,
                    participants: emailId?.email || emailId
                };
                await sendEmailMutation(emailData).unwrap();
            } catch (emailErr) {
                console.warn('Failed to send interview email notification:', emailErr);
                // The interview exists; stay on the page so the recruiter knows to inform people themselves.
                setEmailWarning(true);
                return;
            }

            toast.success('Interview created successfully!', { autoClose: 2000 });
            router.back();
        } catch (err: any) {
            const message = err?.data?.detail || err?.data?.message || 'The interview could not be created. Check the details and try again.';
            setSubmitError(typeof message === 'string' ? message : 'The interview could not be created. Check the details and try again.');
            toast.error(typeof message === 'string' ? message : 'Error creating interview', { autoClose: 2000 });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <PrivateLayout>
            {/* Markup follows the approved prototype (new screens/interview-new.html); fields, validation and submit flow unchanged. */}
            <div className="hv" data-page="interview-new">
                <div className="ph">
                    <div><h1>Create Interview</h1></div>
                    <div className="actions">
                        <button type="button" className="btn primary" onClick={handleCreateInterview} disabled={isSubmitting || isCreating}>
                            {(isSubmitting || isCreating) ? 'Creating...' : 'Create'}
                        </button>
                        <button type="button" className="ibtn" title="Close" aria-label="Close" onClick={() => router.push("/interviews")}><HvIcon name="x" /></button>
                    </div>
                </div>
                {submitError && <div role="alert" className="info red"><HvIcon name="alert" />{submitError}</div>}
                {emailWarning && <div role="status" className="info amber">
                    <HvIcon name="alert" />
                    <div>
                        <b>Interview created, but the invitation email was not sent.</b>
                        <p>Email sending is not set up yet. Please share the interview details with the candidate and interviewers yourself.</p>
                        <button type="button" className="btn sm" style={{ marginTop: 8 }} onClick={() => router.back()}>Back to interviews</button>
                    </div>
                </div>}
                <section className="card">
                    <div className={`form three ${styles.fields}`}>
                        {createInterview
                            ?.filter((field) => field.isChecked)
                            ?.map((field) => {
                                if (field.name === 'panelMembers') return <div key={field.name} className="f full"><ReviewerPicker value={formData.reviewer_ids || []} onChange={ids => handleChange('reviewer_ids', ids)} />{errors.panelMembers && <span className={styles.err}>{errors.panelMembers}</span>}</div>;
                                return (
                                    <SelectionFields
                                        key={field.name}
                                        label={field.label}
                                        name={field.name}
                                        type={field.type}
                                        disabled={field.disabled || field.name === "candidateId" && candidateId ? true : field.name === "jobId" && jobId ? true : false}
                                        error={errors[field.name] || ''}
                                        value={
                                            formData[field.name] ||
                                            (field.type === 'multiSelect' ? [] : '')
                                        }
                                        placeholder={field.placeholder}
                                        options={field.name === 'jobId' ? jobListOption : field.name === 'candidateId' ? candidateOption : field.options}
                                        onChange={(e: any) => {
                                            const value =
                                                field.type === 'date' ||
                                                    field.type === 'select' ||
                                                    field.type === 'multiSelect'
                                                    ? e
                                                    : field.type === 'file'
                                                        ? e.target.files[0]
                                                        : e.target.value;

                                            handleChange(field.name, value);
                                        }}
                                    />
                                );
                            })}
                        <div className="f full">
                            <label>Email</label>
                            <InterviewEmailEditor
                                context={emailContext}
                                disabled={isSubmitting || isCreating}
                                value={formData?.email || ''}
                                onChange={(data) => handleChange('email', data)}
                            />
                            {errors.email && <span className={styles.err}>{errors.email}</span>}
                        </div>
                    </div>
                </section>
            </div>
        </PrivateLayout>
    );
}

export default function page() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <CreateInterviewPage />
        </Suspense>
    );
}