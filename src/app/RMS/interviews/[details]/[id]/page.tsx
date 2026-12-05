'use client';

import { interviewStart } from "@/features/jobs/ReviewerPicker";
import { VoiceInterviewPanel } from "@/features/jobs/VoiceInterviewPanel";
import { RecruiterDraft } from "@/features/jobs/RecruiterDraft";
import ScheduleModal from '@/components/candidates/ScheduleModal';
import Link from "next/link";
import { HvIcon } from "@/features/hv/HvIcon";
import FeedbackDetailsModal from '@/components/interviews/FeedbackDetailsModal';
import FeedbackModal from '@/components/interviews/FeedbackModal';
import InterviewFeedback from '@/components/interviews/InterviewFeedback';
import { readRounds, roundTitle, roundTypeLabel, scheduledLevels } from '@/components/interviews/interviewRounds';
import PrivateLayout from '@/components/Layout/PrivateLayout';
import Loader from '@/components/Loader';
import { useGetCandidateNamesQuery, useGetDropJobQuery } from '@/redux/services/candidatesApi';
import { useGetFeedbackQuery, useGetSingleFeedbackByIdQuery } from '@/redux/services/feedbackApi';
import { useGetSingleInterviewsByIdQuery, useUpdateInterviewMutation } from '@/redux/services/interviewApi';
import dynamic from 'next/dynamic';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';

// Dynamically import the Editor component with SSR disabled
const Editor = dynamic(() => import("@/components/job-openings/RichTextEditor"), {
  loading: () => <p>Loading editor...</p>,
  ssr: false,
})

const interviewDataStatus = {
  candidateName: true,
  interviewDate: true,
  panelMember: true,
  meetingPlatform: true,
  location: true,
  hiringStatus: true,
  subject: true,
  duration: true,
  interviewStatus: true,
  interviewType: true,
  interviewTime: true,
  companyName: true,
  jobId: true,
  candidateId: true,
  panelMembers: true,
  email: true,
}


const interviewData: any[] = [
  {
    name: "companyName",
    label: "Company Name",
    value: "",
    type: "text",
    isReadOnly: true, // Make readonly
  },
  {
    name: "jobId",
    label: "Job Title",
    value: "",
    type: "text",
    isReadOnly: true, // Make readonly
  },
  {
    name: "candidateId",
    label: "Candidate Name",
    value: "",
    type: "text",
    isReadOnly: true, // Make readonly
  },
  {
    name: "interviewDate",
    label: "Interview Date",
    value: "",
    type: "date",
  },
  {
    name: "interviewTime",
    label: "Interview Time",
    value: "",
    type: "time",
  },
  {
    name: "duration",
    label: "Duration",
    value: "",
    type: "text",
  },
  {
    name: "panelMembers",
    label: "Panel Member",
    value: "",
    type: "text",
  },
  {
    name: "meetingPlatform",
    label: "Meeting Platform",
    value: "",
    type: "text",
  },
  {
    name: "interviewType",
    label: "Interview Type",
    value: "",
    type: "select",
    options: [
      { label: "Online", value: "Online" },
      { label: "Offline", value: "Offline" },
    ],
  },
]

function Page() {
  const params = useParams()
  const id = params.id
  const [formData, setFormData] = useState<any>([]);
  const [emailContent, setEmailContent] = useState<string>("")
  const [originalData, setOriginalData] = useState<any>(null)
  const [edit, setEdit] = useState(false);
  const [activeTab, setActiveTab] = useState("details");
  const [interviewStatus, setInterviewStatus] =
    useState<any>(interviewDataStatus);
  const { data, isLoading, refetch } = useGetSingleInterviewsByIdQuery(id as string)
  const [updateInterview, { isLoading: isUpdating }] = useUpdateInterviewMutation()
  const searchParams = useSearchParams()
  const [isModel, setIsModel] = useState(false)
  const [feedbackIsModel, setFeedbackIsModel] = useState(false)
  const [selectedInterviewLevel, setSelectedInterviewLevel] = useState<string>("")
  const [feedbackDetailsIsModel, setFeedbackDetailsIsModel] = useState(false)
  const [currentFeedbackDetails, setCurrentFeedbackDetails] = useState<any>(null)
  const [feedbackToEdit, setFeedbackToEdit] = useState<any>(null)
  const [feedbackIdToFetch, setFeedbackIdToFetch] = useState<number | null>(null)
  const [feedbackDataForModal, setFeedbackDataForModal] = useState<any>(null)
  const router = useRouter()
  const InterviewTitle = searchParams.get("interviewTitle")

  const interviewCandidateId = Number(data?.data?.candidateId);
  const hasCandidate = Number.isSafeInteger(interviewCandidateId) && interviewCandidateId > 0;
  const draftRound = data?.data?.S4 || data?.data?.S3 ? "Final" : data?.data?.S2 ? "Technical" : "Initial";
  // The job's rounds: the interview record is L1, schedules S2..S4 are L2..L4.
  const rounds = readRounds(data?.data?.interviewRounds, data?.data?.hiringFlow);
  const levels = scheduledLevels(data?.data);
  const currentRound = [...rounds].reverse().find(round => levels[round.level - 1]) || rounds[0];
  const nextRound = rounds.find(round => !levels[round.level - 1]);
  const aiRound = rounds.find(round => round.ai);

  // Fetch all feedback for this interview ID
  const {
    data: fetchedFeedbackData,
    isLoading: isFeedbackLoading,
    error: feedbackError,
    refetch: refetchFeedbackList, // Renamed refetch for clarity
  } = useGetFeedbackQuery(data?.data?.id, { skip: !data?.data?.id })

  const {
    data: singleFeedbackData,
    isLoading: isSingleFeedbackLoading,
    isFetching: isSingleFeedbackFetching,
  } = useGetSingleFeedbackByIdQuery(feedbackIdToFetch as number, { skip: feedbackIdToFetch === null })



  // Initialize data when API response is received
  useEffect(() => {
    if (data?.data) {
      setOriginalData(data.data)
      const emailFromAPI = data.data.email || ""
      setEmailContent(emailFromAPI)
      const interviewDatas = interviewData.map((item) => {
        let displayValue = ""
        if (item.name === "jobId") {
          displayValue = data.data.jobTitle || ""
        } else if (item.name === "candidateId") {
          displayValue = data.data.candidateName || ""
        } else if (item.name === "interviewDate") {
          displayValue = data.data[item.name] ? new Date(data.data[item.name]).toISOString().split("T")[0] : ""
        } else {
          displayValue = data.data[item.name] !== undefined ? data.data[item.name] : ""
        }
        const updatedItem: any = {
          ...item,
          value: displayValue,
        }
        return updatedItem
      })
      setFormData(interviewDatas)
    }
  }, [data?.data])

  // Effect to handle opening FeedbackModal once single feedback data is loaded
  useEffect(() => {
    if (feedbackIdToFetch !== null && !isSingleFeedbackLoading && !isSingleFeedbackFetching) {
      setFeedbackDataForModal(singleFeedbackData?.data)
      setFeedbackIsModel(true) // Open the modal after data is ready
    }
  }, [feedbackIdToFetch, isSingleFeedbackLoading, isSingleFeedbackFetching, singleFeedbackData])

  // Effect to handle cleanup when FeedbackModal closes
  useEffect(() => {
    if (!feedbackIsModel) {
      // If modal is closed
      setFeedbackIdToFetch(null) // Reset ID
      setFeedbackDataForModal(null) // Clear data
      // No need to refetch single feedback here, as it will be refetched if needed
      // when feedbackIdToFetch is set again.
    }
  }, [feedbackIsModel])

  // Debug log for emailContent changes

  const handelOnStatus = (name: string, value: boolean) => {
    setInterviewStatus({ ...interviewStatus, [name]: value })
  }

  const handleFieldChange = (fieldName: string, value: any) => {
    setFormData((prevData: any[]) => prevData.map((field) => (field.name === fieldName ? { ...field, value } : field)))
  }

  const handleEmailChange = (content: string) => {
    setEmailContent(content)
  }

  // Handle save functionality
  const handleSave = async () => {
    if (!originalData?.id) {
      toast.error("Interview ID not found")
      return
    }
    try {
      const updateData: any = {
        interviewDate: formData.find((f: any) => f.name === "interviewDate")?.value,
        interviewTime: formData.find((f: any) => f.name === "interviewTime")?.value,
        duration: formData.find((f: any) => f.name === "duration")?.value,
        meetingPlatform: formData.find((f: any) => f.name === "meetingPlatform")?.value,
        interviewType: formData.find((f: any) => f.name === "interviewType")?.value,
        email: emailContent,
      }
      updateData.starts_at = interviewStart(updateData.interviewDate, updateData.interviewTime);
      if (updateData.interviewDate) {
        updateData.interviewDate = new Date(updateData.interviewDate).toISOString()
      }
      const result = await updateInterview({
        id: originalData.id,
        data: updateData,
      }).unwrap()
      toast.success("Interview updated successfully!")
      setEdit(false)
      setInterviewStatus(interviewDataStatus)
      refetch()
    } catch (error: any) {
      console.error("Update error:", error)
      toast.error(error?.data?.message || "Failed to update interview")
    }
  }

  const handelOnSchedule = () => {
    if (data?.data?.id) {
      setIsModel(!isModel)
    } else {
      router.push(`/interviews/create?jobId=${data?.data?.jobId}&candidateId=${data?.data?.candidateId}`)
    }
  }

  const handelOnFeedBack = (levelLabel: string) => {
    setSelectedInterviewLevel(levelLabel)
    setFeedbackDataForModal(null) // Crucial: Reset modal data immediately to prevent old data from showing

    const levelMatch = levelLabel.match(/L(\d+)/)
    const numericLevel = levelMatch ? Number.parseInt(levelMatch[1], 10) : null

    if (numericLevel !== null && fetchedFeedbackData?.data && fetchedFeedbackData.data.length > 0) {
      const existingFeedback = fetchedFeedbackData.data.find((fb: any) => fb.level === numericLevel)
      if (existingFeedback) {
        setFeedbackIdToFetch(existingFeedback.id) // Trigger single fetch
        // The modal will be opened by the useEffect watching singleFeedbackData
      } else {
        setFeedbackIdToFetch(null) // No existing feedback, ensure no single fetch is triggered
        setFeedbackIsModel(true) // Open modal immediately for creation
      }
    } else {
      setFeedbackIdToFetch(null) // No feedback data or no valid level, ensure no single fetch
      setFeedbackIsModel(true) // Open modal immediately for creation
    }
  }

  const handelOnShowFeedbackDetails = (levelLabel: string) => {
    setFeedbackDetailsIsModel(true)
    setCurrentFeedbackDetails(null)

    if (fetchedFeedbackData?.data && fetchedFeedbackData.data.length > 0) {
      const levelMatch = levelLabel.match(/L(\d+)/)
      const numericLevel = levelMatch ? Number.parseInt(levelMatch[1], 10) : null

      if (numericLevel !== null) {
        const foundFeedback = fetchedFeedbackData.data.find((feedback: any) => feedback.level === numericLevel)
        setCurrentFeedbackDetails(foundFeedback || null)
      } else {
        setCurrentFeedbackDetails(null)
      }
    } else {
      setCurrentFeedbackDetails(null)
    }
  }

  const metricLabels: Record<string, string> = { companyName: "Company", duration: "Duration (minutes)", meetingPlatform: "Platform", interviewType: "Interview type" }
  const sections = [
    {
      id: "details", label: "Overview", content: <section className="card">
        <div className="ch"><h3>Interview details</h3><p>{edit ? "Unlock fields to edit the scheduled interview." : "Your scheduled interview and panel information."}</p></div>
        <div className="form three">{formData?.map((interview: any, index: number) => <InterviewField key={index} field={interview} isEdit={edit && interview.name !== "panelMembers"} disabledData={interviewStatus} handelOnStatus={handelOnStatus} onFieldChange={handleFieldChange} />)}</div>
      </section>
    },
    {
      id: "rounds", label: "Rounds & feedback", content: <section className="card">
        <div className="ch"><h3>Interview rounds</h3><p>Manage scheduling and feedback for each stage.</p></div>
        <InterviewFeedback showVoiceInterview data={data?.data} rounds={rounds} handelOnSchedule={handelOnSchedule} handelOnFeedBack={handelOnFeedBack} handelOnShowFeedbackDetails={handelOnShowFeedbackDetails} feedback={fetchedFeedbackData?.data} feedbackLoading={isFeedbackLoading} feedbackError={Boolean(feedbackError)} />
      </section>
    },
    {
      id: "voice", label: "AI interview", content: data?.data?.id
        ? <VoiceInterviewPanel key={`${data.data.id}-${aiRound?.type || "none"}`} interviewId={Number(data.data.id)} defaultOpen mode={aiRound?.type === "ai_video" ? "video" : "audio"} title={aiRound ? `AI interview · L${aiRound.level} ${roundTitle(aiRound)}` : "AI interview"} />
        : <section className="card"><div className="ch"><h3>AI interview</h3></div><div className="empty"><HvIcon name="video" />Load a scheduled interview to create an AI interview link.</div></section>
    },
    {
      id: "ai", label: "AI preparation", content: hasCandidate && !isLoading
        ? <div className="col"><RecruiterDraft key={`questions-${id}-${interviewCandidateId}-${draftRound}`} kind="questions" interviewId={Number(data.data.id)} candidateId={interviewCandidateId} initialRound={draftRound} /><RecruiterDraft key={`feedback-${id}-${interviewCandidateId}`} kind="feedback-summary" candidateId={interviewCandidateId} /></div>
        : <section className="card"><div className="ch"><h3>AI preparation</h3></div><div className="empty"><HvIcon name="spark" />Candidate details are needed to prepare interview questions.</div></section>
    },
    {
      id: "email", label: "Email", content: <section className="card">
        <div className="ch"><h3>Interview email</h3><p>The invitation content saved with this interview.</p></div>
        {edit ? <Editor value={emailContent || ""} onChange={(value: string) => handleEmailChange(value)} disabled={false} /> : emailContent ? <div style={{ fontSize: 13, lineHeight: 1.75, color: "#475467" }} dangerouslySetInnerHTML={{ __html: emailContent }} /> : <div className="empty"><HvIcon name="mail" />No email content has been added.</div>}
      </section>
    },
  ]

  return (
    <PrivateLayout>
      {/* Markup follows the approved prototype (new screens/interview-detail.html); data, handlers and modals unchanged. */}
      <div className="hv" data-page="interview-detail">
        <ScheduleModal isModel={isModel} data={data?.data} setIsModel={setIsModel} InterviewRefetch={refetch} emailId={data?.data?.emailId} roundType={nextRound?.type} roundTitle={nextRound ? `L${nextRound.level} · ${roundTitle(nextRound)}` : undefined} />
        <FeedbackModal
          isModel={feedbackIsModel}
          data={data?.data}
          setIsModel={setFeedbackIsModel}
          refetch={refetch}
          refetchFeedbackList={refetchFeedbackList}
          interviewLevel={selectedInterviewLevel}
          initialFeedbackData={feedbackDataForModal}
        />
        <FeedbackDetailsModal
          isModel={feedbackDetailsIsModel}
          setIsModel={setFeedbackDetailsIsModel}
          feedbackData={currentFeedbackDetails}
          isLoading={isFeedbackLoading}
          candidateName={data?.data?.candidateName}
        />

        <Link className="back" href={`/RMS/interviews/${params.details}`}>← Back to interviews</Link>
        <div className="ph">
          <div>
            <span className="eyebrow">{`${InterviewTitle || "Interview"} / Interview #${id}`}</span>
            <h1 style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              {data?.data?.candidateName || "Interview details"}
              {currentRound ? <><span className="chip">L{currentRound.level} · {roundTitle(currentRound)}</span><span className="chip grey">{roundTypeLabel(currentRound.type)}</span></> : <span className="chip">{draftRound} round</span>}
              <span className="chip blue">{String(data?.data?.interviewType || "Interview")}</span>
              {nextRound ? <span className="chip amber">Next: L{nextRound.level} {roundTypeLabel(nextRound.type)}</span> : <span className="chip green">All rounds scheduled</span>}
            </h1>
          </div>
          <div className="actions">
            {hasCandidate && <Link className="btn" href={`/RMS/candidates/${params.details}/${interviewCandidateId}?jobTitle=${encodeURIComponent(InterviewTitle || "")}`}><HvIcon name="users" />Candidate profile</Link>}
            <Link className="btn" href={`/RMS/job-openings/${params.details}`}><HvIcon name="brief" />Job opening</Link>
            <button type="button" className="btn primary" onClick={edit ? handleSave : () => setEdit(true)} disabled={isUpdating}><HvIcon name={edit ? "check" : "edit"} />{isUpdating ? "Saving..." : edit ? "Save changes" : "Edit interview"}</button>
          </div>
        </div>
        <div className="met">
          {["companyName", "duration", "meetingPlatform", "interviewType"].map(name => <div key={name}><small>{metricLabels[name]}</small><b>{String(formData?.find((field: { name: string }) => field.name === name)?.value || "Not provided")}</b></div>)}
        </div>
        <div className="info"><HvIcon name="help" /><div><b>Interview workspace</b> · Prepare, conduct and review each conversation. Use AI interview to create a candidate link and review the transcript and recording. Use Rounds &amp; feedback for scheduling and interviewer responses.</div></div>

        <div className="tabs" role="tablist" aria-label="Record sections">
          {sections.map((section, index) => <button key={section.id} type="button" role="tab" id={`iv-tab-${section.id}`} aria-controls={`iv-panel-${section.id}`} aria-selected={activeTab === section.id} tabIndex={activeTab === section.id ? 0 : -1}
            className={activeTab === section.id ? "on" : ""} style={activeTab === section.id ? { background: "#fff", boxShadow: "0 2px 6px #33265b14" } : undefined}
            onClick={() => setActiveTab(section.id)} onKeyDown={event => {
              let next = index;
              if (event.key === 'ArrowRight') next = (index + 1) % sections.length;
              else if (event.key === 'ArrowLeft') next = (index + sections.length - 1) % sections.length;
              else if (event.key === 'Home') next = 0;
              else if (event.key === 'End') next = sections.length - 1;
              else return;
              event.preventDefault(); setActiveTab(sections[next].id); document.getElementById(`iv-tab-${sections[next].id}`)?.focus();
            }}>{section.label}</button>)}
        </div>
        {sections.map(section => <div key={section.id} id={`iv-panel-${section.id}`} role="tabpanel" aria-labelledby={`iv-tab-${section.id}`} hidden={activeTab !== section.id}>{section.content}</div>)}
      </div>
      <Loader isLoading={isLoading || isUpdating || isSingleFeedbackLoading || isSingleFeedbackFetching} />
    </PrivateLayout>
  );
}

/** One overview field: a locked input that unlocks with its own pencil in edit mode (same rules as the shared JobDetails). */
function InterviewField({ field, isEdit, disabledData, handelOnStatus, onFieldChange }: {
  field: { name: string; label: string; value: string; type: string; isReadOnly?: boolean; options?: { label: string; value: string }[] };
  isEdit: boolean; disabledData: Record<string, boolean>; handelOnStatus: (name: string, value: boolean) => void; onFieldChange: (name: string, value: string) => void;
}) {
  const editable = isEdit && !field.isReadOnly && !disabledData?.[field.name];
  const showEditIcon = isEdit && !field.isReadOnly && disabledData?.[field.name];
  const raw = field.value === "-" ? "" : field.value;
  let shown = field.value || "-";
  if (field.type === "date" && field.value && field.value !== "-") {
    const date = new Date(field.value);
    if (!Number.isNaN(date.getTime())) shown = date.toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" });
  }
  const onChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onFieldChange(field.name, e.target.value);
  return (
    <div className="f">
      <label htmlFor={`ivf-${field.name}`}>{field.label}</label>
      <div className="lockf">
        {!editable ? <input id={`ivf-${field.name}`} className="input" value={String(shown)} disabled readOnly />
          : field.type === "select" ? <select id={`ivf-${field.name}`} className="input" name={field.name} value={raw} onChange={onChange}><option value="">Select {field.label}</option>{field.options?.map(o => <option key={o.value} value={o.label}>{o.label}</option>)}</select>
          : <input id={`ivf-${field.name}`} className="input" name={field.name} type={field.type} value={raw ?? ""} onChange={onChange} placeholder={field.type === "text" ? `Enter ${field.label.toLowerCase()}` : undefined} />}
        {showEditIcon && <button type="button" className="ibtn" title={`Edit ${field.label}`} aria-label={`Edit ${field.label}`} onClick={() => handelOnStatus(field.name, false)}><HvIcon name="edit" /></button>}
      </div>
    </div>
  );
}
export default Page;
