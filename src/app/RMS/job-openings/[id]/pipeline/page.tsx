'use client';

import React, { useEffect, useState } from 'react';
import JobOpeningCard from '@/components/JobOpeningCard';
import PrivateLayout from '@/components/Layout/PrivateLayout';
import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import { useGetCandidateCountByJobOpeningIdQuery, useGetJobOpeningByIdQuery, useUpdateJobOpeningMutation } from '@/redux/services/jobOpeningsApi';
import { HvIcon } from '@/features/hv/HvIcon';
import { CountUp } from '@/features/hv/primitives';
import Loader from '@/components/Loader';
import { toast } from 'react-toastify';
import { fStatus, jobType, workMode } from '@/components/job-openings/NewJobPosting';
import { jobOpeningDontsList, jobOpeningDosList } from '@/components/CommonData';



const initialJobInfoStatus = {
  // jobid: true,
  location: true,
  jobtitle: true,
  recruiter: true,
  noofopenings: true,
  duedate: true,
  budget: true,
  joblink: true,
  companyname: true, // Added company name to initial status
  hiringflow: true,
  jobType: true,
  workMode: true,
  status: true,
}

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

// Hiring Flow options - same as create form
const hiringFlowOptions: OptionType[] = [
  { value: "L1", label: "L1" },
  { value: "L1 - L2", label: "L1 - L2" },
  { value: "L1 - L2 - L3", label: "L1 - L2 - L3" },
  { value: "L1 - L2 - L3 - L4", label: "L1 - L2 - L3 - L4" },
]

// const jobInfoFields = [
//   { label: 'Job ID', value: '#f6tyw7', name: 'jobid', type: 'text' },
//   { label: 'Location', value: 'Hyderabad', name: 'location', type: 'text' },
//   {
//     label: 'Job Title',
//     value: 'UI/UX Designer',
//     name: 'jobtitle',
//     type: 'text'
//   },
//   { label: 'Recruiter', value: 'G.krishna', name: 'recruiter', type: 'text' },
//   {
//     label: 'No. of Openings',
//     value: 'UI/UX Designer',
//     name: 'noofopenings',
//     type: 'text'
//   },
//   { label: 'Due Date', value: '10-02-2025', name: 'duedate', type: 'text' },
//   { label: 'Budget', value: '5,00,000', name: 'budget', type: 'text' },
//   {
//     label: 'Job Link',
//     value: 'www.kdigital.ai',
//     isLink: true,
//     name: 'joblink',
//     type: 'url'
//   }
// ];

function JobPipelinePage() {
  const [isEdit, setIsEdit] = useState<boolean>(false);
  const [jobStatus, setJobStatus] = useState<any>(initialJobInfoStatus);
  const params = useParams();
  const pathname = usePathname();
  const id = params.id;
  // Candidate counts for the KPI strip (formerly fetched inside JobOpeningStats).
  const { data: countData, isLoading: countLoading } = useGetCandidateCountByJobOpeningIdQuery(id as string)

  // State for all editable job data
  const [jobData, setJobData] = useState({
    jobTitle: "",
    companyName: "",
    jobId: "",
    jobDescription: "",
    jobLink: "",
    budget: 0,
    noOfOpenings: 0,
    location: "",
    recruiter: "",
    requiredSkills: [] as string[],
    hiringDueDate: "", // Added hiring due date
    hiringFlow: "",
    jobType: "",
    workMode: "",
    status: "",
  })

  const { data, isLoading, isError, refetch } = useGetJobOpeningByIdQuery(Number(id))
  const [updateJobOpening, { isLoading: isUpdating }] = useUpdateJobOpeningMutation()

  const job = data?.data

  // Initialize jobData when job data is loaded
  useEffect(() => {
    if (job) {
      setJobData({
        jobTitle: job?.jobTitle || "",
        companyName: job?.companyName || "",
        jobId: job?.jobId || "",
        jobDescription: job?.jobDescription || "",
        jobLink: job?.jobLink || "",
        budget: job?.budget || 0,
        noOfOpenings: job?.noOfOpenings || 0,
        location:
          typeof job?.location === "string"
            ? job?.location
            : Array.isArray(job?.location)
              ? (job?.location as string[]).join(", ")
              : "",
        requiredSkills: job?.requiredSkills || [],
        recruiter: job?.recruiter || "",
        hiringDueDate: job?.hiringDueDate ? new Date(job?.hiringDueDate)?.toISOString()?.split("T")[0] : "",
        hiringFlow: job.hiringFlow || "",
        jobType: job?.jobType || "",
        workMode: job?.workMode || "",
        status: job?.status || "",
      })
    }
  }, [job])


  if (isLoading) {
    return (
      <PrivateLayout>
        <Loader />
      </PrivateLayout>
    )
  }

  if (isError || !job) {
    return (
      <PrivateLayout>
        <div className="hv" data-page="job-pipeline"><div className="info red" role="alert"><HvIcon name="alert" />Failed to load job details.</div></div>
      </PrivateLayout>
    )
  }

  const formattedDate = new Date(job?.createdAt).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })

  const jobInfoFields = [
    { label: "Job ID", value: jobData?.jobId || "-", name: "jobid", type: "text", isReadOnly: true, },
    { label: "Company Name", value: jobData?.companyName || "-", name: "companyname", type: "text" },
    { label: "Job Title", value: jobData?.jobTitle || "-", name: "jobtitle", type: "text" },
    { label: "Recruiter", value: jobData?.recruiter || "-", name: "recruiter", type: "text" },
    { label: "No. of Openings", value: jobData?.noOfOpenings?.toString() || "-", name: "noofopenings", type: "number" },
    { label: "Hiring Due Date", value: jobData?.hiringDueDate || "-", name: "duedate", type: "date" },
    { label: "Budget", value: jobData?.budget?.toString() || "-", name: "budget", type: "number" },
    { label: "Job Link", value: jobData?.jobLink || "-", name: "joblink", type: "url", isLink: true },
    {
      label: "Location",
      value: jobData?.location || "-",
      name: "location",
      type: "select",
      options: cityOptions,
    },
    {
      label: "Hiring Flow", // Added hiring flow field
      value: jobData.hiringFlow || "-",
      name: "hiringflow",
      type: "select",
      options: hiringFlowOptions,
    },
    {
      label: "Work Mode", // Added hiring flow field
      value: jobData.workMode || "-",
      name: "workMode",
      type: "select",
      options: workMode,
    },
    {
      label: "Job Type", // Added hiring flow field
      value: jobData.jobType || "-",
      name: "jobType",
      type: "select",
      options: jobType,
    },
    {
      label: "Status", // Added hiring flow field
      value: jobData.status || "-",
      name: "status",
      type: "select",
      options: fStatus,
    },
  ]

  // Function to update individual field values
  const updateJobField = (fieldName: string, value: any) => {
    setJobData((prev) => ({
      ...prev,
      [fieldName]: value,
    }))
  }

  const handleSave = async () => {
    const payload = {
      jobTitle: jobData?.jobTitle,
      companyName: jobData?.companyName,
      jobId: jobData?.jobId,
      jobDescription: jobData?.jobDescription,
      jobLink: jobData?.jobLink,
      budget: jobData?.budget,
      noOfOpenings: jobData?.noOfOpenings,
      location: Array.isArray(jobData?.location) ? jobData.location.join(", ") : jobData.location,
      recruiter: jobData?.recruiter,
      requiredSkills: jobData?.requiredSkills,
      hiringDueDate: jobData?.hiringDueDate,
      hiringFlow: jobData.hiringFlow,
      workMode: jobData.workMode,
      jobType: jobData.jobType,
      status: jobData.status,
    }

    try {
      const res = await updateJobOpening({ id: Number(id), data: payload }).unwrap()
      toast.success("Job updated successfully!")
      setIsEdit(false)
      setJobStatus(initialJobInfoStatus)
      refetch()
    } catch (error) {
      console.error(error)
      toast.error("Failed to update job.")
    }
  }


  const crumb = pathname?.split("/")?.[1] || ""
  const skills = jobData?.requiredSkills ?? []
  const shown = (field: { value: string; type: string; isLink?: boolean }) => {
    if (field.isLink && field.value !== "-" && field.value) {
      return <Link className="more" href={field.value.startsWith("http") ? field.value : `https://${field.value}`} target="_blank" rel="noopener noreferrer" style={{ wordBreak: "break-all" }}>{field.value}</Link>
    }
    if (field.type === "date" && field.value !== "-" && field.value) {
      return new Date(field.value).toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" })
    }
    return field.value || "-"
  }
  const kpis = [
    { label: "Total Applications", icon: "file", tone: "", value: countData?.data?.noOfApp ?? 0 },
    { label: "Shortlisted", icon: "star", tone: "ic-green", value: countData?.data?.Shortlisted ?? 0 },
    { label: "Interviewed", icon: "cal", tone: "ic-blue", value: countData?.data?.Interviewed ?? 0 },
    { label: "Selected", icon: "check", tone: "ic-teal", value: countData?.data?.Selected ?? 0 },
    { label: "Unassessed", icon: "clock", tone: "ic-amber", value: countData?.data?.Unassessed ?? 0 },
    { label: "Rejected", icon: "x", tone: "ic-red", value: countData?.data?.Rejected ?? 0 },
  ]

  // Markup follows the approved prototype (new screens/job-pipeline.html); data and actions are unchanged.
  return (
    <PrivateLayout>
      <div className="hv" data-page="job-pipeline">
        <p style={{ fontSize: 12, color: "var(--muted)", textTransform: "capitalize" }}>
          <Link className="more" href={`/${crumb}`}>{crumb}</Link> &gt; <b style={{ color: "var(--ink)" }}>{job?.jobTitle}</b>
        </p>
        <div className="ph">
          <div><h1>{job?.jobTitle}</h1></div>
          <div className="actions">
            {isEdit ? (
              <button data-ui="button" data-variant="primary" className="btn primary" onClick={handleSave} disabled={isUpdating}>
                {isUpdating ? "Saving..." : "Save"}
              </button>
            ) : (
              <button data-ui="button" data-variant="primary" className="btn" onClick={() => window.location.assign(`/RMS/job-openings/${params.id}`)}>
                <HvIcon name="edit" />Edit
              </button>
            )}
          </div>
        </div>

        <div className="kpis" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))" }}>
          {kpis.map((k) => (
            <div key={k.label} className="card kpi lift">
              <div className="k-top"><span className={`k-ico ${k.tone}`}><HvIcon name={k.icon} /></span>{k.label}</div>
              <div className="k-val"><CountUp value={k.value} /></div>
            </div>
          ))}
        </div>
        <Loader isLoading={countLoading} />

        {isEdit ? (
          <JobOpeningCard
            isEdit={isEdit}
            jobStatus={jobStatus}
            setJobStatus={setJobStatus}
            jobInfoFields={jobInfoFields}
            jobData={jobData}
            updateJobField={updateJobField}
          />
        ) : (
          <div className="col">
            <section className="card">
              <div className="ch"><h3>Job Opening Details</h3><div className="r"><span className="act-dot">Active</span></div></div>
              <div className="kv2">
                {jobInfoFields.map((field) => (
                  <div key={field.name}><small>{field.label}</small><b>{shown(field)}</b></div>
                ))}
              </div>
            </section>
            <section className="card">
              <div className="ch"><h3>Job Description</h3></div>
              {jobData?.jobDescription ? (
                <div className="prose prose-sm max-w-none" style={{ fontSize: 13, color: "#475467", lineHeight: 1.75 }} dangerouslySetInnerHTML={{ __html: jobData.jobDescription }} />
              ) : (
                <div className="empty"><HvIcon name="file" />No description available.</div>
              )}
              <p className="sect" style={{ margin: "14px 0 8px" }}>Required Skills</p>
              {skills.length > 0 ? (
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{skills.map((skill, index) => <span key={index} className="tag">{skill}</span>)}</div>
              ) : (
                <div className="empty"><HvIcon name="target" />No skills listed yet.</div>
              )}
            </section>
            <div className="grid g12">
              <section className="card s6"><div className="ch"><h3>Do&apos;s:</h3></div>
                <ul className="dd" style={{ margin: 0, padding: 0 }}>{jobOpeningDosList.map((item, index) => <li key={index}><span style={{ color: "var(--green)" }}><HvIcon name="check" /></span>{item}</li>)}</ul>
              </section>
              <section className="card s6"><div className="ch"><h3>Don&apos;ts:</h3></div>
                <ul className="dd" style={{ margin: 0, padding: 0 }}>{jobOpeningDontsList.map((item, index) => <li key={index}><span style={{ color: "var(--red)" }}><HvIcon name="x" /></span>{item}</li>)}</ul>
              </section>
            </div>
          </div>
        )}
      </div>
    </PrivateLayout>
  );
}

export default JobPipelinePage;
