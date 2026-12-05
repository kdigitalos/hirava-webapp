"use client"
import { candidateFormDetails } from "@/constants/SelectionData";
import React, { useState, useEffect, Suspense } from 'react';
import { useAppSelector } from '@/redux/store';
import SelectionFields from '@/components/common/SelectionFields';
import PrivateLayout from '@/components/Layout/PrivateLayout';
import { useRouter, useSearchParams } from 'next/navigation';
import { useGetDropJobQuery, useCreateCandidateMutation } from '@/redux/services/candidatesApi';
import { useGetJobCandidateQuery } from '@/redux/services/jobOpeningsApi';
import Loader from '@/components/Loader';
import { toast } from 'react-toastify';
import { uploadFile } from '@/lib/fileUpload';
import { HvIcon } from '@/features/hv/HvIcon';
import styles from './create.module.css';

const CreateCandidate = () => {
    const [formData, setFormData] = useState<{ [key: string]: any }>({});
    const [errors, setErrors] = useState<{ [key: string]: string }>({});
    const [error, setError] = useState<string[]>([]);
    const [uploadingFiles, setUploadingFiles] = useState<{ [key: string]: boolean }>({});
    const [candidates, setCandidates] = useState<any>([]);
    const [questions, setQuestions] = useState<any>([]);
    const router = useRouter()
    const searchParams = useSearchParams();
    const id = searchParams.get('id');
    const { jobData } = useAppSelector((store) => store?.editFieldData);
    const { data: getJobList, isLoading } = useGetDropJobQuery()

    // Create candidate mutation
    const [createCandidate, { isLoading: isCreating }] = useCreateCandidateMutation();

    // Get candidates based on selected jobOpeningId
    const { data: candidatesData, isLoading: candidatesLoading } = useGetJobCandidateQuery(
        formData?.jobId?.value || undefined,
        {
            skip: !formData?.jobId?.value
        }
    );

    useEffect(() => {
        if (candidatesData?.data?.length > 0) {
            setCandidates(candidatesData?.data?.[0]?.extraField);
            const question = candidatesData?.data?.[0]?.questions?.length > 0 ? candidatesData?.data?.[0]?.questions?.map((q: any) => ({
                question: q?.question,
                ans: ''
            })) : [];
            setQuestions(question);
        }
        else if (candidatesData?.data?.length === 0) {
            // No custom form saved for this job (true for every new job): use the standard candidate form.
            const required = ["firstName", "lastName", "mobile", "email"];
            setCandidates(candidateFormDetails.map((field) => ({ ...field, mandator: required.includes(field.name) })));
            setQuestions([]);
        }
    }, [candidatesData, formData?.jobId?.value]);

    const jobListOption = getJobList?.data?.map((item: { jobId: string, id: number }) => {
        return {
            label: item?.jobId,
            value: item?.id
        }
    })

    useEffect(() => {
        if (id) {
            const candidate = jobListOption?.find((job: { value: number }) =>
                job?.value === parseInt(id)
            );
            setFormData((prev) => ({
                ...prev,
                ["jobId"]: candidate
            }));
        }

    }, [id, getJobList])


    const handleChange = (name: string, value: any) => {
        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));

        // Clear error when user starts typing
        if (errors[name]) {
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[name];
                return newErrors;
            });
        }
    };

    const handleAnswerChange = (index: number, value: string) => {
        const updatedQuestions = [...questions];
        updatedQuestions[index].ans = value;
        setQuestions(updatedQuestions);

        // Clear error for that question if user types something
        const updatedErrors = [...error];
        updatedErrors[index] = "";
        setError(updatedErrors);
    };

    // Handle file upload
    const handleFileUpload = async (fieldName: string, file: File) => {
        try {
            setUploadingFiles(prev => ({ ...prev, [fieldName]: true }));

            const uploadResult = await uploadFile(file);

            if (uploadResult.success) {
                setFormData(prev => ({
                    ...prev,
                    [fieldName]: uploadResult.fileUrl,
                    [`${fieldName}FileName`]: uploadResult.fileName // store file name
                }));
                toast.success('File uploaded successfully!');
                setErrors(prev => ({
                    ...prev,
                    [fieldName]: ""
                }));
            } else {
                setErrors(prev => ({
                    ...prev,
                    [fieldName]: uploadResult.error || 'Upload failed'
                }));
                toast.error(uploadResult.error || 'Upload failed');
            }
        } catch (error) {
            console.error('File upload error:', error);
            setErrors(prev => ({
                ...prev,
                [fieldName]: 'Upload failed. Please try again.'
            }));
            toast.error('Upload failed. Please try again.');
        } finally {
            setUploadingFiles(prev => ({ ...prev, [fieldName]: false }));
        }
    };

    // Validate individual field
    const validateField = (field: any, value: any) => {
        if (field.isChecked && field.mandator) {
            // Check if field is empty
            if (!value || (typeof value === 'string' && value.trim() === '') ||
                (Array.isArray(value) && value.length === 0)) {
                return `${field.label} is required`;
            }

            // Email validation
            if (field.type === 'email' && value) {
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(value)) {
                    return `${field.label} must be a valid email`;
                }
            }
        }
        return '';
    };

    // Validate mandatory fields
    const validateForm = () => {
        const newErrors: { [key: string]: string } = {};

        // Check if job is selected
        if (!formData.jobId?.value) {
            newErrors.jobId = 'Please select a Job ID';
        }

        // Check mandatory candidate fields
        candidates?.forEach((field: any) => {
            const fieldError = validateField(field, formData[field.name]);
            if (fieldError) {
                newErrors[field.name] = fieldError;
            }
        });

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    // Create candidate function
    const handleCreateCandidate = async () => {
        try {

            // Validate form
            if (!validateForm()) {
                toast.error('Please fix the validation errors');
                return;
            }

            const newErrors = questions.map((q: any) =>
                q.ans.trim() === "" ? "This question is required." : ""
            );

            setError(newErrors);

            const hasErrors = newErrors.some((err: string) => err !== "");
            if (hasErrors) return;

            // Check if any files are still uploading
            const isUploading = Object.values(uploadingFiles).some(uploading => uploading);
            if (isUploading) {
                toast.error('Please wait for file uploads to complete');
                return;
            }

            // Prepare candidate data
            const candidateData = {
                jobOpeningId: formData.jobId.value,
                object: candidates?.map((field: any) => ({
                    name: field.name,
                    label: field.label,
                    type: field.type,
                    value: formData[field.name] || '',
                    isChecked: field.isChecked,
                    mandator: field.mandator
                })),
                questions: questions
            };

            console.log("🚀 ~ Creating candidate with data:", candidateData);

            // Create candidate
            const response = await createCandidate(candidateData).unwrap();

            if (response) {
                toast.success('Candidate created successfully!');
                router.push(id ? `/candidates/${id}` : '/candidates');
                setFormData({});
                setCandidates([]);
                setErrors({});
                setUploadingFiles({});
            }
        } catch (error: any) {
            console.error('Create candidate error:', error);
            toast.error(error?.data?.message || 'Failed to create candidate');
        }
    };

    // Markup and classes follow the approved prototype (new screens/candidate-new.html); fields, validation and the create call are unchanged.
    const visibleFields = candidates?.length > 0 ? candidates.filter((field: { isChecked: boolean }) => field.isChecked) : [];
    return (
        <PrivateLayout>
            <div className="hv" data-page="candidate-new">
                <div className="ph">
                    <div><h1 data-ui="title">Create Candidate</h1></div>
                    <div className="actions" style={{ alignItems: 'center' }}>
                        <div className={styles.job}>
                            <SelectionFields
                                label="Job ID"
                                name="jobId"
                                type="select"
                                value={
                                    formData["jobId"]
                                }
                                error={errors.jobId || ''}
                                options={jobListOption || []}
                                onChange={(e: any) => {
                                    const value = e
                                    handleChange("jobId", value);
                                }}
                            />
                        </div>
                        <button data-ui="button" data-variant="primary" type="button"
                            className='btn primary'
                            onClick={handleCreateCandidate}
                            disabled={isCreating}
                        >
                            {isCreating ? 'Creating...' : 'Create'}
                        </button>
                        <button type="button" className="ibtn" title="Close" aria-label="Close" onClick={() => router.back()}><HvIcon name="x" /></button>
                    </div>
                </div>

                {visibleFields.length > 0 && <section className="card">
                    <div className="ch"><h3>Candidate details</h3></div>
                    <div className={styles.fields}>
                        {visibleFields.map((field: any) => {
                            return (
                                <div key={field.name} className={field.type === 'file' || field.type === 'textarea' ? styles.wide : undefined}>
                                    <SelectionFields
                                        label={field.label}
                                        name={field.name}
                                        type={field.type}
                                        required={field.mandator}
                                        value={
                                            field.type === 'file'
                                                ? formData[`${field.name}FileName`] || ''
                                                : formData[field.name] || (field.type === 'multiSelect' ? [] : '')
                                        }
                                        error={errors[field.name] || ''}
                                        placeholder={
                                            field.type === 'file'
                                                ? formData[`${field.name}FileName`] || 'Choose a file'
                                                : field.placeholder
                                        }
                                        options={field.options}
                                        onChange={(e: any) => {
                                            const value =
                                                field.type === 'date' ||
                                                    field.type === 'select' ||
                                                    field.type === 'multiSelect'
                                                    ? e
                                                    : field.type === 'file'
                                                        ? (async () => {
                                                            const file = e.target.files[0];
                                                            if (file) {
                                                                await handleFileUpload(field.name, file);
                                                            }
                                                        })()
                                                        : e.target.value;

                                            if (field.type !== 'file') {
                                                handleChange(field.name, value);
                                            }
                                        }}
                                    />
                                    {uploadingFiles[field.name] && (
                                        <div className="hint" style={{ fontSize: 11.5, color: 'var(--purple)', marginTop: 4 }}>
                                            📤 Uploading {field.label}...
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </section>}

                {questions?.length > 0 && <section className="card">
                    <div className="ch"><h3>Questions :</h3></div>
                    <div className="form" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))' }}>
                        {questions?.map((question: any, index: number) => (
                            <div key={index} className="f">
                                <label htmlFor={`question-${index}`}>{question?.question} <i>*</i></label>
                                <textarea data-ui="field" id={`question-${index}`}
                                    style={error[index] ? { borderColor: 'var(--red)' } : undefined}
                                    placeholder="Type your answer here..."
                                    value={question?.ans}
                                    onChange={(e) => handleAnswerChange(index, e.target.value)}
                                />
                                {error[index] && (
                                    <span style={{ fontSize: 11.5, color: 'var(--red)' }}>{error[index]}</span>
                                )}
                            </div>
                        ))}
                    </div>
                </section>}
            </div>
            <Loader isLoading={isLoading || candidatesLoading || isCreating || Object.values(uploadingFiles).some(uploading => uploading)} />
        </PrivateLayout>
    );
}

export default function Page() {
    return (
        <Suspense fallback={<div className="hv"><div className="empty"><HvIcon name="clock" />Loading...</div></div>}>
            <CreateCandidate />
        </Suspense>
    );
}
