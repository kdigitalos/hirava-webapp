"use client"

import PrivateLayout from "@/components/Layout/PrivateLayout"
import CandidateAssessment from "./CandidateAssessment"
import JobDetails from "@/components/common/JobDetails"
import { useState, useEffect, type ReactNode } from "react"
import HiringFlowList from "@/components/candidates/HiringFlowList"
import { OfferPanel } from "@/features/offers/OfferPanel"
import { EraseCandidate } from "@/features/candidate-privacy/CandidatePrivacy"
import { BookingInvite } from "@/features/interview-booking/BookingInvite"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { HvIcon } from "@/features/hv/HvIcon"
import { Avatar } from "@/features/hv/primitives"
import { stageChip } from "@/features/applicants/ApplicantPanel"
import styles from "./profile.module.css"
import AiInterviewModal from "@/components/candidates/AiInterviewModal"
import { type InterviewRound, readRounds, scheduledLevels, roundTitle } from "@/components/interviews/interviewRounds"
import { useGetCandidateByIdQuery, useUpdateCandidateMutation } from "@/redux/services/candidatesApi"
import Loader from "@/components/Loader"
import { toast } from "react-toastify"
import { uploadFile } from "@/lib/fileUpload"
import ScheduleModal from "@/components/candidates/ScheduleModal"
import { useGetSingleInterviewsByCandidateIdQuery } from "@/redux/services/interviewApi"
import { initialsOf } from "@/lib/initials";

// Gender options for select field
const genderOptions = [
  { label: "Male", value: "male" },
  { label: "Female", value: "female" },
]

// Location options for select field
const locationOptions = [
  { label: "Hyderabad", value: "hyderabad" },
  { label: "Bangalore", value: "bangalore" },
  { label: "Mumbai", value: "mumbai" },
  { label: "Surat", value: "surat" },
  { label: "Delhi", value: "delhi" },
  { label: "Pune", value: "pune" },
  { label: "Chennai", value: "chennai" },
  { label: "Remote", value: "remote" },
]

// Add status options
const StatusOptions = [
  { label: "Shortlisted", value: "Shortlisted" },
  { label: "On hold", value: "On hold" },
  { label: "Interviewed", value: "Interviewed" },
  { label: "Selected", value: "Selected" },
  { label: "Unassessed", value: "Unassessed" },
  { label: "Rejected", value: "Rejected" },
  { label: "Withdrawn", value: "Withdrawn" },
]
// Add status options
const ContactedOptions = [
  { label: "Contacted", value: "Contacted" },
  { label: "Not contacted", value: "Not contacted" }

]

function Page() {
  const [edit, setEdit] = useState<boolean>(false)
  const [candidateData, setCandidateData] = useState<any[]>([])
  const [candidateStatus, setCandidateStatus] = useState<any>({})
  const [jobOpeningId, setJobOpeningId] = useState<number>(0)
  const [uploadingFiles, setUploadingFiles] = useState<{ [key: string]: boolean }>({})
  const [errors, setErrors] = useState<{ [key: string]: string }>({}) // Track errors
  const [status, setStatus] = useState("")
  const [contacted, setContacted] = useState("Not contacted")
  const [isModel, setIsModel] = useState(false)
  const [scheduleRound, setScheduleRound] = useState<InterviewRound | null>(null)
  const [aiRound, setAiRound] = useState<InterviewRound | null>(null)
  const router = useRouter()
  const params = useParams()
  const searchParams = useSearchParams()

  const jobTitleParam = searchParams.get("jobTitle")

  const candidateId = params.id; // ID fetch karvu (18 in your example)

  // API Call
  const { data: candidateResponse, isLoading, isError, refetch } = useGetCandidateByIdQuery(Number(candidateId));
  const jobTitle = jobTitleParam || (candidateResponse?.data as { jobTitle?: string } | undefined)?.jobTitle || ""
  const emailId = candidateResponse?.data?.object?.find((i) => i?.name === 'email')?.value
  const { data, isLoading: cIsLoading, refetch: InterviewRefetch } = useGetSingleInterviewsByCandidateIdQuery(Number(candidateId));


  const [updateCandidate, { isLoading: isUpdating }] = useUpdateCandidateMutation()

  // Initialize data when API response is received
  useEffect(() => {
    if (candidateResponse?.data) {
      const { object, jobOpeningId: jobId } = candidateResponse.data

      // Set job opening ID
      setJobOpeningId(jobId)

      // Process candidate fields and add options for select fields
      const processedFields = object.map((field: any) => {
        const processedField = { ...field }

        // Add options for select fields
        if (field.type === "select") {
          if (field.name === "gender") {
            processedField.options = genderOptions
          } else if (field.name === "currentLocation" || field.name === "locationPreference") {
            processedField.options = locationOptions
          }
        }

        // Format date values for input fields
        if (field.type === "date" && field.value) {
          try {
            const date = new Date(field.value)
            processedField.value = date.toISOString().split("T")[0] // Format as YYYY-MM-DD
          } catch (error) {
            console.error("Date formatting error:", error)
          }
        }

        // Handle select field values
        if (field.type === "select" && typeof field.value === "object" && field.value?.label) {
          processedField.value = field.value.label
        }

        return processedField
      })

      setCandidateData(processedFields)

      // Initialize candidate status (for edit mode)
      const initialStatus: any = {}
      processedFields.forEach((field: any) => {
        initialStatus[field.name] = true // All fields disabled by default
      })
      setCandidateStatus(initialStatus)
      const cData: any = candidateResponse?.data
      setStatus(cData?.status)
      setContacted(cData?.contacted)
    }
  }, [candidateResponse])

  const handelOnStatus = (name: string, value: boolean) => {
    setCandidateStatus({ ...candidateStatus, [name]: value })
  }

  // Handle field value changes
  const handleFieldChange = (fieldName: string, value: any) => {
    setCandidateData((prevData) => prevData.map((field) => (field.name === fieldName ? { ...field, value } : field)))

    // Clear errors when user changes field
    if (errors[fieldName]) {
      setErrors((prev) => ({
        ...prev,
        [fieldName]: "",
      }))
    }
  }

  // Handle file upload - simplified version
  const handleFileUpload = async (fieldName: string, file: File) => {
    try {
      setUploadingFiles((prev) => ({ ...prev, [fieldName]: true }))

      const uploadResult = await uploadFile(file)

      if (uploadResult.success) {
        // Update candidate data with file URL
        setCandidateData((prevData) =>
          prevData.map((field) =>
            field.name === fieldName
              ? {
                ...field,
                value: uploadResult.fileUrl,
                fileName: uploadResult.fileName, // Store file name for display
              }
              : field,
          ),
        )

        toast.success("File uploaded successfully!")

        setErrors((prev) => ({
          ...prev,
          [fieldName]: "",
        }))
      } else {
        setErrors((prev) => ({
          ...prev,
          [fieldName]: uploadResult.error || "Upload failed",
        }))
        toast.error(uploadResult.error || "Upload failed")
      }
    } catch (error) {
      console.error("File upload error:", error)
      setErrors((prev) => ({
        ...prev,
        [fieldName]: "Upload failed. Please try again.",
      }))
      toast.error("Upload failed. Please try again.")
    } finally {
      setUploadingFiles((prev) => ({ ...prev, [fieldName]: false }))
    }
  }

  // Handle save functionality
  const handleSave = async () => {
    if (!candidateId || !jobOpeningId) {
      toast.error("Missing required information")
      return
    }

    try {
      // Prepare data for API
      const updateData = {
        jobOpeningId: jobOpeningId,
        status: status,
        contacted: contacted,
        object: candidateData.map((field) => {
          const processedField = { ...field }

          // Handle select field values - convert back to object format if needed
          if (field.type === "select" && typeof field.value === "string") {
            const option = field.options?.find((opt: any) => opt.label === field.value)
            if (option) {
              processedField.value = {
                label: option.label,
                value: option.value,
              }
            }
          }

          // Handle date fields - convert back to ISO string
          if (field.type === "date" && field.value) {
            try {
              const date = new Date(field.value)
              processedField.value = date.toISOString()
            } catch (error) {
              console.error("Date conversion error:", error)
            }
          }

          return processedField
        }),
      }

      await updateCandidate({
        id: Number(candidateId),
        data: updateData,
      }).unwrap()

      toast.success("Candidate updated successfully!")
      setEdit(false)

      // Reset all fields to disabled state
      const resetStatus: any = {}
      candidateData.forEach((field) => {
        resetStatus[field.name] = true
      })
      setCandidateStatus(resetStatus)

      // Refetch data to get updated values
      refetch()
    } catch (error: any) {
      console.error("Update error:", error)
      toast.error(error?.data?.message || "Failed to update candidate")
    }
  }

  // Handle cancel edit
  const handleCancelEdit = () => {
    setCandidateData(current => current.map(field => {
      const original = candidateResponse?.data?.object?.find(item => item.name === field.name);
      let value = original?.value ?? "";
      if (field.type === "date" && value && !Number.isNaN(new Date(value).getTime())) value = new Date(value).toISOString().split("T")[0];
      if (value && typeof value === "object" && "label" in value) value = value.label;
      return {...field, ...original, value};
    }));
    setStatus(candidateResponse?.data?.status || "Unassessed");
    setContacted((candidateResponse?.data as {contacted?: string} | undefined)?.contacted || "Not contacted");
    setEdit(false)
    // Reset candidate status
    const resetStatus: any = {}
    candidateData.forEach((field) => {
      resetStatus[field.name] = true
    })
    setCandidateStatus(resetStatus)
    // Refetch original data
    refetch()
  }

  if (isLoading) {
    return (
      <PrivateLayout>
        <Loader />
      </PrivateLayout>
    )
  }

  if (isError || !candidateResponse?.data) {
    return (
      <PrivateLayout>
        <div className="hv" data-page="candidate-profile">
          <div role="alert" className="info red"><HvIcon name="alert" />Failed to load candidate details. Please try again.</div>
        </div>
      </PrivateLayout>
    )
  }

  // Filter only checked fields for display
  const visibleFields = candidateData.filter((field) => field.isChecked)

  const interviewRecord = data?.data?.[0]
  // Rounds come from the job's interview configuration; jobs without one get the classic four stages.
  const rounds = readRounds((candidateResponse.data as { interviewRounds?: unknown }).interviewRounds, candidateResponse.data.hiringFlow)
  const scheduled = scheduledLevels(interviewRecord)
  const nextRound = rounds.find((_, index) => !scheduled[index])
  const roundsScheduled = !nextRound

  // Without an interview record the candidate is first scheduled through the interview form (creates L1).
  const createInterview = () => router.push(`/interviews/create?jobId=${candidateResponse?.data?.jobOpeningId}&candidateId=${candidateResponse?.data?.id}`)
  const handelOnSchedule = (round?: InterviewRound) => {
    if (data?.data?.length > 0) {
      setScheduleRound(round ?? nextRound ?? null)
      setIsModel(!isModel)
    } else {
      createInterview()
    }
  }
  const handleAiLink = (round: InterviewRound) => {
    if (interviewRecord?.id) setAiRound(round)
    else createInterview()
  }
  const openNextRound = () => { if (nextRound?.ai) handleAiLink(nextRound); else handelOnSchedule(nextRound) }

  const fieldValue = (name: string) => String(candidateData.find(field => field.name.toLowerCase() === name.toLowerCase())?.value || "");
  const candidateName = [fieldValue("firstName"), fieldValue("lastName")].filter(value => value && value !== "-").join(" ") || "Candidate";
  const consentFields = visibleFields.filter(field => /consent/i.test(field.name + field.label));
  const documentFields = visibleFields.filter(field => field.type === "file" || /resume/i.test(field.name));
  const profileFields = visibleFields.filter(field => !consentFields.includes(field) && !documentFields.includes(field));
  const renderFields = (fields: typeof candidateData) => fields.map(field => <JobDetails key={field.name}
    jobDetails={{...field, isRequired: field.mandator}} isEdit={edit}
    disabledData={candidateStatus} handelOnStatus={handelOnStatus} onFieldChange={handleFieldChange}
    onFileChange={handleFileUpload} uploadingFiles={uploadingFiles} errors={errors}/>);
  const profile = <section className="card">
    <div className="ch"><h3>{edit ? "Edit candidate profile" : "Candidate profile"}</h3><p>{edit ? "Unlock a field to make changes, then save your updates." : "Details provided for this application."}</p></div>
    <div className={styles.fields}>
      <div className="f"><label htmlFor="candidate-status">Application status</label>{edit ? <select data-ui="field" className="input" id="candidate-status" value={status} onChange={event=>setStatus(event.target.value)}>{StatusOptions.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select> : <p><span className={`chip dot ${stageChip(status || "Unassessed")}`}>{status || "Unassessed"}</span></p>}</div>
      <div className="f"><label htmlFor="candidate-contacted">Contact status</label>{edit ? <select data-ui="field" className="input" id="candidate-contacted" value={contacted} onChange={event=>setContacted(event.target.value)}>{ContactedOptions.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select> : <p><span className="chip grey">{contacted}</span></p>}</div>
      {renderFields(profileFields)}
    </div>
  </section>;
  const sections: { id: string; label: string; content: ReactNode }[] = [
    {id:"profile",label:"Overview",content:profile},
    {id:"answers",label:"Application answers",content:<ApplicationAnswers answers={candidateResponse.data.questions} />},
    {id:"assessment",label:"AI assessment",content:<CandidateAssessment key={JSON.stringify(candidateResponse.data.object)} candidateId={Number(candidateId)} onProfileUpdated={edit ? undefined : refetch}/>},
    {id:"documents",label:"Documents",content:<section className="card"><div className="ch"><h3>Application documents</h3><p>Open the candidate&apos;s resume or update it in edit mode.</p></div>{documentFields.length ? <div className={styles.fields}>{renderFields(documentFields)}</div> : <div className="empty"><HvIcon name="file" />No documents are available for this application.</div>}</section>},
    {id:"scheduling",label:"Self-scheduling",content:<section className="card"><div className="ch"><h3>Self-scheduling</h3><p>Offer times; the candidate books one.</p></div><BookingInvite candidateId={Number(candidateId)} stage={candidateResponse.data.status || "Unassessed"} onBooked={() => void refetch()} /></section>},
    {id:"offer",label:"Offer",content:<section className="card"><div className="ch"><h3>Offer</h3><p>Offer, candidate acceptance and hire.</p></div><OfferPanel candidateId={Number(candidateId)} stage={candidateResponse.data.status || "Unassessed"} onChanged={() => void refetch()} /></section>},
    {id:"consent",label:"Consent & records",content:<section className="card">
      <div className="ch"><h3>Consent records</h3><p>Original application and processing consent, retained for reference.</p></div>
      {consentFields.length ? <div className={styles.audit}>{renderFields(consentFields)}</div> : <div className="empty"><HvIcon name="shield" />No consent records were returned for this application.</div>}
      <p className="sect" style={{margin:"18px 0 4px"}}>Privacy</p>
      <p style={{fontSize:12,color:"var(--muted)",marginBottom:10}}>Personal data of this candidate.</p>
      <EraseCandidate candidateId={Number(candidateId)} onErased={() => void refetch()} />
    </section>},
  ]
  const phone = fieldValue("phone") || fieldValue("mobile") || fieldValue("phoneNumber") || "Not provided"
  return <PrivateLayout>
    <ScheduleModal isModel={isModel} data={interviewRecord} setIsModel={setIsModel} InterviewRefetch={InterviewRefetch} emailId={emailId} roundType={scheduleRound?.type} roundTitle={scheduleRound ? `L${scheduleRound.level} · ${roundTitle(scheduleRound)}` : undefined}/>
    <AiInterviewModal round={aiRound} interviewId={interviewRecord?.id ? Number(interviewRecord.id) : undefined} candidateName={candidateName} onClose={() => setAiRound(null)}/>
    <div className="hv" data-page="candidate-profile">
      <Link className="back" href={`/RMS/candidates/${params.details}?jobTitle=${encodeURIComponent(jobTitle || "")}`}>← Back to candidates</Link>
      <div className="ph">
        <div style={{display:"flex",gap:14,alignItems:"center",minWidth:0}}>
          <Avatar name={candidateName} initials={initialsOf(candidateName)} size="lg" />
          <div style={{minWidth:0}}><span className="eyebrow">{`${jobTitle || "Job application"} / Candidate #${candidateId}`}</span>
            <h1 data-ui="title" style={{display:"flex",gap:10,alignItems:"center",flexWrap:"wrap"}}>{candidateName} <span className={`chip dot ${stageChip(status || "Unassessed")}`}>{status || "Unassessed"}</span><span className="chip grey">{contacted || "Not contacted"}</span></h1></div>
        </div>
        <div className="actions">{edit ? <>
          <button data-ui="button" type="button" className="btn" onClick={handleCancelEdit} disabled={isUpdating}><HvIcon name="x" />Cancel</button>
          <button data-ui="button" type="button" className="btn primary" onClick={handleSave} disabled={isUpdating}><HvIcon name="check" />{isUpdating ? "Saving..." : "Save changes"}</button>
        </> : <>
          <Link data-ui="button" className="btn" href={`/RMS/job-openings/${jobOpeningId}`}><HvIcon name="brief" />View job opening</Link>
          <Link data-ui="button" className="btn" href={`/RMS/interviews/${jobOpeningId}`}><HvIcon name="list" />View job interviews</Link>
          <button data-ui="button" type="button" className="btn" onClick={()=>setEdit(true)}><HvIcon name="edit" />Edit profile</button>
          {status !== "Offered" && status !== "Hired" && <button data-ui="button" type="button" className="btn primary" onClick={openNextRound} disabled={status === "Rejected" || cIsLoading || roundsScheduled}><HvIcon name={nextRound?.ai ? "spark" : "cal"} />{roundsScheduled ? "Rounds scheduled" : nextRound?.ai ? "Create AI interview link" : "Schedule interview"}</button>}
        </>}</div>
      </div>
      <div className="met">
        <div><small>Email</small><b title={fieldValue("email") || undefined}>{fieldValue("email") || "Not provided"}</b></div>
        <div><small>Phone</small><b>{phone}</b></div>
        <div><small>Applying for</small><b>{jobTitle || "Job #" + jobOpeningId}</b></div>
        <div><small>Application status</small><b>{status || "Unassessed"}</b></div>
      </div>
      <section className="card">
        <div className="ch"><h3>Hiring flow</h3><p>{`Interview rounds for this job${status === "Hired" ? " · candidate hired" : status === "Offered" ? " · offer stage" : nextRound ? ` · next: L${nextRound.level} ${roundTitle(nextRound)}` : " · all rounds scheduled"}.`}</p></div>
        <div className={styles.flow}><HiringFlowList rounds={rounds} l1={interviewRecord} onSchedule={handelOnSchedule} onAiLink={handleAiLink} candidateOverallStatus={status} disabled={cIsLoading}/></div>
      </section>
      <SectionTabs sections={sections} />
    </div>
    <Loader isLoading={isLoading || isUpdating || cIsLoading}/>
  </PrivateLayout>;
}
export default Page;


/** Pill tabs over the record sections (prototype .tabs), with arrow-key navigation like the previous record workspace. */
function SectionTabs({ sections }: { sections: { id: string; label: string; content: ReactNode }[] }) {
  const [active, setActive] = useState(sections[0]?.id)
  return <div className="col">
    <div className="tabs" role="tablist" aria-label="Record sections">
      {sections.map((section, index) => <button key={section.id} type="button" role="tab" id={`cp-tab-${section.id}`} aria-controls={`cp-panel-${section.id}`} aria-selected={active === section.id} tabIndex={active === section.id ? 0 : -1}
        className={active === section.id ? "on" : ""} style={active === section.id ? { background: "#fff", boxShadow: "0 2px 6px #33265b14" } : undefined} onClick={() => setActive(section.id)} onKeyDown={event => {
          let next = index
          if (event.key === "ArrowRight") next = (index + 1) % sections.length
          else if (event.key === "ArrowLeft") next = (index + sections.length - 1) % sections.length
          else if (event.key === "Home") next = 0
          else if (event.key === "End") next = sections.length - 1
          else return
          event.preventDefault(); setActive(sections[next]!.id); document.getElementById(`cp-tab-${sections[next]!.id}`)?.focus()
        }}>{section.label}</button>)}
    </div>
    {sections.map(section => <div key={section.id} id={`cp-panel-${section.id}`} role="tabpanel" aria-labelledby={`cp-tab-${section.id}`} hidden={active !== section.id} tabIndex={0} className="col">{section.content}</div>)}
  </div>
}

type Answer = { id: string; question: string; type: string; answer: string | string[] };

/** Answers to the job's application questions, with the wording the candidate saw when applying. */
function ApplicationAnswers({ answers }: { answers: unknown }) {
  const list = Array.isArray(answers) ? answers.filter((a): a is Answer => !!a && typeof a === "object" && typeof a.question === "string") : [];
  return <section className="card">
    <div className="ch"><h3>Application answers</h3><p>Answers given on the public application form.</p></div>
    {list.length ? <div className="kv2" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(320px,1fr))" }}>{list.map(a => <div key={a.id}>
      <small>{a.question}</small>
      <b className={styles.answer}>{Array.isArray(a.answer) ? (a.answer.length ? a.answer.join(", ") : "Not answered") : a.answer || "Not answered"}</b>
    </div>)}</div> : <div className="empty"><HvIcon name="msg" />No application questions were answered for this application.</div>}
  </section>;
}
