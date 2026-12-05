import { ReviewerPicker, feedbackDeadline, interviewStart } from "@/features/jobs/ReviewerPicker";
import React, { useState } from 'react'
import { Dialog, DialogContent, DialogTitle } from '../ui/dialog';
import SelectionFields from '../common/SelectionFields';
import { interviewSchedule } from '@/constants/SelectionData';
import { InterviewEmailEditor } from "@/features/jobs/InterviewEmailEditor";
import { useCreateInterviewScheduleMutation } from '@/redux/services/interviewScheduleApi';
import { toast } from 'react-toastify';
import { useSendEmailScheduleMutation } from '@/redux/services/sendEmailApi';
import { platformLabel } from '@/components/interviews/interviewRounds';

interface ModalProps {
    isModel: boolean;
    setIsModel: React.Dispatch<React.SetStateAction<boolean>>;
    InterviewRefetch: any
    data: any
    emailId: string
    /** Type of the round being scheduled (e.g. face_to_face, whatsapp); sets the platform label and default interview type. */
    roundType?: string
    /** Optional heading for the round, e.g. "L2 · Technical interview". */
    roundTitle?: string
}

const ScheduleModal = ({ isModel, setIsModel, InterviewRefetch, data, emailId, roundType, roundTitle }: ModalProps) => {
    const [enteredData, setFormData] = useState<{ [key: string]: any }>({});
    const typeOptions = interviewSchedule.find(field => field.name === 'interviewType')?.options || [];
    const defaultType = roundType ? typeOptions.find(option => option.value === (roundType === 'face_to_face' ? 'Offline' : 'Online')) : undefined;
    // The round's default interview type applies until the user picks one.
    const formData: typeof enteredData = defaultType && enteredData.interviewType === undefined ? { ...enteredData, interviewType: defaultType } : enteredData;
    const fieldLabel = (name: string, label: string) => name === 'meetingPlatform' ? platformLabel(roundType) : label;
    const [errors, setErrors] = useState<{ [key: string]: string }>({});
    const [createInterviewSchedule, { isLoading: isCreating }] = useCreateInterviewScheduleMutation();
    const [sendEmailMutation, { isLoading: isSending }] = useSendEmailScheduleMutation();

    const displayDate = (value: unknown, time = false) => value instanceof Date && !Number.isNaN(value.getTime())
        ? value.toLocaleString("en-GB", time ? { hour: "2-digit", minute: "2-digit", hour12: true } : { day: "numeric", month: "long", year: "numeric" }) : String(value || "");
    const emailContext = {
        candidate_id: Number(data?.candidateId), job_id: Number(data?.jobId),
        company: String(data?.companyName || ""),
        date: displayDate(formData.interviewDate), time: displayDate(formData.interviewTime, true),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        duration: String(formData.duration || ""), platform: String(formData.meetingPlatform || ""),
        interview_type: String(formData.interviewType?.value || formData.interviewType || ""),
    };

    const handleChange = (name: string, value: any) => {
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
        setErrors({ ...errors, [name]: "" })
    };

    const validateForm = () => {
        const newErrors: { [key: string]: string } = {};

        interviewSchedule
            .filter(field => field.isChecked && field.mandator && field.name !== 'panelMembers')
            .forEach(field => {
                const value = formData[field.name];
                if (
                    value === undefined ||
                    value === null ||
                    (typeof value === 'string' && value.trim() === '') ||
                    (Array.isArray(value) && value.length === 0)
                ) {
                    newErrors[field.name] = `${fieldLabel(field.name, field.label) || field.name} is required`;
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
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const formatDateForRedux = (val: any) => {
        if (val instanceof Date) {
            return val.toISOString();
        }
        return val;
    };

    const handleSubmit = async () => {
        if (!validateForm()) return;

        try {
            const { jobId, candidateId, interviewType, ...otherFields } = formData;
            const payload = {
                jobId: data?.jobId,
                candidateId: data?.candidateId,
                interviewId: data?.id,
                interviewType: interviewType?.value || interviewType,
                ...otherFields,
                starts_at: interviewStart(formData.interviewDate, formData.interviewTime),
                feedback_due_at: feedbackDeadline(formData.interviewDate, formData.interviewTime),
                interviewDate: formatDateForRedux(formData?.interviewDate),
                interviewTime: formatDateForRedux(formData?.interviewTime),
            };
            await createInterviewSchedule(payload).unwrap();

            try {
                const emailData = {
                    companyName: data?.companyName,
                    duration: formData?.duration,
                    emailDes: formData?.email?.trim() ? formData.email
                        : `<p>Dear ${data?.candidateName || 'Candidate'},</p><p>Your interview with ${data?.companyName || 'our team'} is scheduled${formData?.duration ? ` (${formData.duration} minutes${formData?.meetingPlatform ? `, ${formData.meetingPlatform}` : ''})` : ''}. Details are in the calendar invitation.</p><p>Regards,<br/>Hiring team</p>`,
                    interviewDate: formatDateForRedux(formData?.interviewDate),
                    interviewTime: formatDateForRedux(formData?.interviewTime),
                    interviewType: formData?.interviewType?.label || formData?.interviewType,
                    meetingPlatform: formData?.meetingPlatform,
                    panelMembers: formData?.panelMembers,
                    participants: emailId
                };
                await sendEmailMutation(emailData).unwrap();
            } catch (emailErr) {
                console.warn('Failed to send interview email notification:', emailErr);
            }

            toast.success('Interview created successfully!', { autoClose: 2000 });
            InterviewRefetch();
        } catch (err) {
            toast.error('Error creating interview', { autoClose: 2000 });
        } finally {
            setIsModel(false);
            setFormData({});
        }
    };

    return (
        <Dialog open={isModel} onOpenChange={(e) => { setIsModel(e); setFormData({}); setErrors({}) }}>
            <DialogContent className='overflow-y-auto bg-white max-h-[80vh] max-w-[70vw] rounded-[20px] scrollbar-hide p-6'>
                <DialogTitle className='border-b border-b-[#C8C4C4] pb-4'>Interview Schedule{roundTitle ? ` · ${roundTitle}` : ''}</DialogTitle>

                <div className='max-h-[60vh] overflow-auto'>
                    <div className='grid items-center grid-cols-1 md:gap-4 md:grid-cols-2'>
                        {/* <div className='flex flex-wrap items-center gap-12'> */}
                        {interviewSchedule.length > 0
                            && interviewSchedule
                                ?.filter((field) => field.isChecked)
                                ?.map((field) => {
                                    if (field.name === 'panelMembers') return <div key={field.name}><ReviewerPicker value={formData.reviewer_ids || []} onChange={ids => handleChange('reviewer_ids', ids)} />{errors.panelMembers && <p className="text-red-700 text-sm">{errors.panelMembers}</p>}</div>;
                                    return (
                                        <SelectionFields
                                            key={field.name}
                                            label={fieldLabel(field.name, field.label)}
                                            name={field.name}
                                            type={field.type}
                                            disabled={field.disabled}
                                            error={errors[field.name] || ''}
                                            value={
                                                formData[field.name] ||
                                                (field.type === 'multiSelect' ? [] : '')
                                            }
                                            placeholder={field.name === 'meetingPlatform' && roundType ? platformLabel(roundType) : field.placeholder}
                                            options={field.options}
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
                                })
                        }
                    </div>
                    <div className='mt-6'>
                        <label className={`flex text-base font-medium mb-2.5`}>Email</label>
                        <InterviewEmailEditor
                            context={emailContext}
                            disabled={isCreating || isSending}
                            value={formData?.email || ''}
                            onChange={(data) => handleChange('email', data)}
                        />
                        {errors.email && <span className='pl-1 text-sm text-red-500'>{errors.email}</span>}
                    </div>
                </div>

                <div className='flex justify-center p-2'>
                    <button data-ui="button" data-variant="primary" disabled={(isCreating || isSending) ? true : false} className='w-max text-white text-lg bg-[#4F46E5] px-8 py-2 rounded-lg' onClick={handleSubmit}>
                        Add {(isCreating || isSending) && "..."}
                    </button>
                </div>

            </DialogContent>
        </Dialog>
    )
}

export default ScheduleModal