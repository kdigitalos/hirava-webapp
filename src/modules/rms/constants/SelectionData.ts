type OptionType = { label: string; value: string | number };

type FieldType =
  | "text"
  | "email"
  | "multiSelect"
  | "date"
  | "select"
  | "file"
  | "date-time"
  | "checkbox";

export interface CreateJob {
  label: string;
  name: string;
  type: FieldType;
  typeLabel?: string;
  placeholder?: string;
  mandator?: boolean;
  required?: boolean;
  isEdit?: boolean;
  isChecked?: boolean;
  isBorderBottom?: boolean;
  value?: any;
  error?: string | null;
  disabled?: boolean;
  accept?: string;
  onChange?: any;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  options?: OptionType[];
  isReadOnly?: boolean
}

export const createJobData: CreateJob[] = [
  // {
  //   label: "Company Name",
  //   name: "companyName",
  //   type: "text",
  //   isChecked: true,
  //   mandator: true,
  // },
  {
    label: "Department",
    name: "department",
    type: "multiSelect",
    options: [
      {
        label: "UX",
        value: "ux",
      },
      {
        label: "Engineering",
        value: "engineering",
      },
      {
        label: "HR",
        value: "hr",
      },
    ],
    isChecked: true,
    mandator: true,
  },
  // {
  //   label: "Number of Openings",
  //   name: "openings",
  //   type: "text",
  //   isChecked: true,
  //   mandator: true,
  // },
  // {
  //   label: "Target Hiring Date",
  //   name: "hiringDate",
  //   type: "date",
  //   isChecked: true,
  //   mandator: true,
  // },
  {
    label: "Salary Range (Open/Hidden)",
    name: "open",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "",
    name: "hidden",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  // {
  //   label: "Job Type",
  //   name: "jobType",
  //   type: "select",
  //   options: [
  //     {
  //       label: "Full Time",
  //       value: "fulltime",
  //     },
  //     {
  //       label: "Part Time",
  //       value: "parttime",
  //     },
  //     {
  //       label: "Internship",
  //       value: "internship",
  //     },
  //   ],
  //   isChecked: true,
  //   mandator: true,
  // },
  {
    label: "Notice Period",
    name: "noticePeriod",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Experience",
    name: "experience",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  // {
  //   label: "Work Mode",
  //   name: "workMode",
  //   type: "select",
  //   options: [
  //     {
  //       label: "Remote",
  //       value: "remote",
  //     },
  //     {
  //       label: "On-site",
  //       value: "onsite",
  //     },
  //     {
  //       label: "Hybrid",
  //       value: "hybrid",
  //     },
  //   ],
  //   isChecked: true,
  //   mandator: true,
  // },
  // {
  //   label: "Job Mode",
  //   name: "jobMode",
  //   type: "text",
  //   isChecked: true,
  //   mandator: true,
  // },
  {
    label: "Perks",
    name: "perks",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  // {
  //   label: "Hiring Flow",
  //   name: "hiringFlow",
  //   type: "select",
  //   options: [
  //     {
  //       label: "L1",
  //       value: "L1",
  //     },
  //     {
  //       label: "L1 - L2",
  //       value: "L1 - L2",
  //     },
  //     {
  //       label: "L1 - L2 - L3",
  //       value: "L1 - L2 - L3",
  //     },
  //     {
  //       label: "L1 - L2 - L3 - L4",
  //       value: "L1 - L2 - L3 - L4",
  //     },
  //   ],
  //   isChecked: true,
  //   mandator: true,
  // },
];

export const candidateFormDetails: CreateJob[] = [
  {
    label: "First Name",
    name: "firstName",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Last Name",
    name: "lastName",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Gender",
    name: "gender",
    type: "select",
    options: [
      {
        label: "Male",
        value: "male",
      },
      {
        label: "Female",
        value: "female",
      },
    ],
    isChecked: true,
    mandator: true,
  },
  {
    label: "Date Of Birth",
    name: "dob",
    type: "date",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Mobile",
    name: "mobile",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "E-Mail",
    name: "email",
    type: "email",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Experience",
    name: "experience",
    type: "text",
    placeholder: "Total experience in years, e.g. 4",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Notice Period",
    name: "noticePeriod",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Current Job Title",
    name: "currentJobTitle",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Current CTC",
    name: "currentCTC",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Expected CTC",
    name: "expectedCTC",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Current Company",
    name: "currentCompany",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Current Location",
    name: "currentLocation",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Linked In ID/URL",
    name: "linkedin",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Referred By",
    name: "referredBy",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Available Date",
    name: "availableDate",
    type: "date",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Available Time",
    name: "availableTime",
    type: "date",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Location Preference",
    name: "locationPreference",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Work Mode Preference",
    name: "workModePreference",
    type: "select",
    options: [
      { label: "Work from Office", value: "work_from_office" },
      { label: "Hybrid", value: "hybrid" },
      { label: "Work from Home", value: "work_from_home" },
    ],
    isChecked: true,
    mandator: true,
  },
  {
    label: "Job Type",
    name: "jobType",
    type: "select",
    options: [
      { label: "Full-Time", value: "full_time" },
      { label: "Contract", value: "contract" },
      { label: "Free-lancing", value: "freelancing" },
    ],
    isChecked: true,
    mandator: true,
  },
  {
    label: "Upload Resume",
    name: "resume",
    type: "file",
    isChecked: true,
    mandator: true,
  },
];

export const previewFormDetails: CreateJob[] = [
  {
    label: "First Name",
    name: "firstNameP",
    type: "text",
    placeholder: "Name",
  },
  { label: "Last Name", name: "lastNameP", type: "text", placeholder: "Name" },
  {
    label: "Gender",
    name: "genderP",
    type: "select",
    options: [
      { label: "Male", value: "maleP" },
      { label: "Female", value: "femaleP" },
    ],
  },
  {
    label: "Date Of Birth",
    name: "dobP",
    type: "date",
    placeholder: "DD/MM/YYYY",
  },
  { label: "Mobile", name: "mobileP", type: "text" },
  { label: "E-Mail", name: "emailP", type: "text", placeholder: "Email" },
  { label: "Notice Period", name: "noticePeriodP", type: "text" },
  { label: "Current Job Title", name: "currentJobTitleP", type: "text" },
  { label: "Current CTC", name: "currentCTCP", type: "text" },
  { label: "Expected CTC", name: "expectedCTCP", type: "text" },
  { label: "Current Company", name: "currentCompanyP", type: "text" },
  { label: "Current Location", name: "currentLocationP", type: "text" },
  { label: "Linked In ID/URL", name: "linkedinP", type: "text" },
  { label: "Referred By", name: "referredByP", type: "text" },
  { label: "Available Time", name: "availableTimeP", type: "date" },
  { label: "Location Preference", name: "locationPreferenceP", type: "text" },
  { label: "Upload Resume", name: "resumeP", type: "file" },
];

export const jobEditData: CreateJob[] = [
  {
    label: "c",
    name: "checked",
    type: "checkbox",
    isChecked: true,
    mandator: false,
  },
  {
    label: "Field Name",
    name: "fieldName",
    type: "text",
  },
  {
    label: "Field Type",
    name: "fieldType",
    type: "select",
    options: [
      { label: "Text Box", value: "text" },
      { label: "Calander", value: "date" },
      { label: "Pick List", value: "select" },
      { label: "Multi Pick List", value: "multiSelect" },
      { label: "File Upload", value: "file" },
    ],
  },
  {
    label: "Values",
    name: "values",
    type: "text",
  },
  {
    label: "Mandator",
    name: "mandator",
    type: "checkbox",
    isChecked: true,
    mandator: true,
  },
];

export const addQuestionData: CreateJob[] = [
  {
    label: "Question",
    name: "question",
    type: "text",
  },
  // {
  //   label: "Question Type",
  //   name: "questionType",
  //   type: "text",
  // },
];

export const candidateCreateData: CreateJob[] = [
  {
    label: "First Name",
    name: "firstName",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Last Name",
    name: "lastName",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Gender",
    name: "gender",
    type: "select",
    options: [
      {
        label: "Male",
        value: "male",
      },
      {
        label: "Female",
        value: "female",
      },
    ],
    isChecked: true,
    mandator: true,
  },
  {
    label: "E-Mail",
    name: "email",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Mobile",
    name: "mobile",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Date Of Birth",
    name: "dob",
    type: "date",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Experience",
    name: "experienceC",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Notice Period",
    name: "noticePeriod",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Current CTC",
    name: "currentCTC",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Expected CTC",
    name: "expectedCTC",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Current Location",
    name: "currentLocation",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Current Company",
    name: "currentCompany",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Current Job Title",
    name: "currentJobTitle",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Linked In ID/URL",
    name: "linkedin",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Referred By",
    name: "referredBy",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Available Time",
    name: "availableTime",
    type: "date",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Location Preference",
    name: "locationPreference",
    type: "select",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Work Mode Preference",
    name: "workModePreference",
    type: "select",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Work Type",
    name: "workType",
    type: "select",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Upload Resume",
    name: "resume",
    type: "file",
    isChecked: true,
    mandator: true,
  },
];

export const createInterview: CreateJob[] = [
  {
    label: "Company Name",
    name: "companyName",
    type: "text",
    isChecked: true,
    mandator: true,
    disabled: true
  },
  {
    label: "Job ID",
    name: "jobId",
    type: "select",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Interview Date",
    name: "interviewDate",
    type: "date",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Interview Time",
    name: "interviewTime",
    type: "date",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Duration (minutes)",
    name: "duration",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Panel Members",
    name: "panelMembers",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Candidate Name",
    name: "candidateId",
    type: "select",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Meeting Platform",
    name: "meetingPlatform",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Interview Type",
    name: "interviewType",
    type: "select",
    options: [
      {
        label: "Online",
        value: "Online",
      },
      {
        label: "Offline",
        value: "Offline",
      },
    ],
    isChecked: true,
    mandator: true,
  },
];
export const interviewSchedule: CreateJob[] = [
  {
    label: "Interview Date",
    name: "interviewDate",
    type: "date",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Interview Time",
    name: "interviewTime",
    type: "date",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Duration",
    name: "duration",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Panel Members",
    name: "panelMembers",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Meeting Platform",
    name: "meetingPlatform",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Interview Type",
    name: "interviewType",
    type: "select",
    options: [
      {
        label: "Online",
        value: "Online",
      },
      {
        label: "Offline",
        value: "Offline",
      },
    ],
    isChecked: true,
    mandator: true,
  },
];
// export const feedBack: CreateJob[] = [
//   {
//     label: "Interviewer Name",
//     name: "interviewerName",
//     type: "text",
//     isChecked: true,
//     mandator: true,
//   },
//   {
//     label: "Date",
//     name: "date",
//     type: "date",
//     isChecked: true,
//     mandator: true,
//   },
//   {
//     label: "Time",
//     name: "time",
//     type: "date",
//     isChecked: true,
//     mandator: true,
//   },
//   {
//     label: "Interview Mode",
//     name: "interviewMode",
//     type: "select",
//     options: [
//       {
//         label: "Virtual",
//         value: "Virtual",
//       },
//       {
//         label: "In-Person",
//         value: "In-Person",
//       },
//       {
//         label: "Telephonic",
//         value: "Telephonic",
//       },
//     ],
//     isChecked: true,
//     mandator: true,
//   },
//   {
//     label: "Overall Rating",
//     name: "overallRating",
//     type: "select",
//     options: [
//       {
//         label: "1",
//         value: "1",
//       },
//       {
//         label: "2",
//         value: "2",
//       },
//       {
//         label: "3",
//         value: "3",
//       },
//       {
//         label: "4",
//         value: "4",
//       },
//       {
//         label: "5",
//         value: "5",
//       },
//     ],
//     isChecked: true,
//     mandator: true,
//   },
//   {
//     label: "Final Recommendation",
//     name: "finalRecommendation",
//     type: "select",
//     options: [
//       {
//         label: "Hire",
//         value: "Hire",
//       },
//       {
//         label: "Hold",
//         value: "Hold",
//       },
//       {
//         label: "Reject",
//         value: "Reject",
//       },
//     ],
//     isChecked: true,
//     mandator: true,
//   },

// ];


// Assuming CreateJob is an interface that defines the structure of these fields


export const feedBack: CreateJob[] = [
  {
    label: "Job ID",
    name: "jobId",
    type: "text",
    isChecked: true,
    mandator: false,
    isReadOnly: true, // Make it read-only
  },
  {
    label: "Candidate Name",
    name: "candidateName",
    type: "text",
    isChecked: true,
    mandator: false,
    isReadOnly: true, // Make it read-only
  },
  {
    label: "Interviewer Name",
    name: "interviewerName",
    type: "text",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Date",
    name: "date",
    type: "date",
    isChecked: true,
    mandator: true,
  },
  {
    label: "Time",
    name: "time",
    type: "date", // Added missing 'type' property
    isChecked: true,
    mandator: true,
  },
  {
    label: "Interview Mode",
    name: "interviewMode",
    type: "select",
    options: [
      {
        label: "Virtual",
        value: "Virtual",
      },
      {
        label: "In-Person",
        value: "In-Person",
      },
      {
        label: "Telephonic",
        value: "Telephonic",
      },
    ],
    isChecked: true,
    mandator: true,
  },
  {
    label: "Overall Rating",
    name: "overallRating",
    type: "select",
    options: [
      {
        label: "1",
        value: "1",
      },
      {
        label: "2",
        value: "2",
      },
      {
        label: "3",
        value: "3",
      },
      {
        label: "4",
        value: "4",
      },
      {
        label: "5",
        value: "5",
      },
    ],
    isChecked: true,
    mandator: true,
  },
  {
    label: "Final Recommendation",
    name: "finalRecommendation",
    type: "select",
    options: [
      {
        label: "Hire",
        value: "Hire",
      },
      {
        label: "Hold",
        value: "Hold",
      },
      {
        label: "Reject",
        value: "Reject",
      },
    ],
    isChecked: true,
    mandator: true,
  },
  {
    label: "Interview Level",
    name: "level", // Name for the interview level field
    type: "text",
    isChecked: true,
    mandator: false,
    isReadOnly: true, // Make it read-only
  },
]

export const JobOpeningsEdit: CreateJob[] = [
  { label: "JOB ID", name: "id", type: "checkbox", isChecked: true },
  { label: "JOB TITLE", name: "jobTitle", type: "checkbox", isChecked: true },
  { label: "COMPANY NAME", name: "companyName", type: "checkbox", isChecked: true },
  { label: "NO.OF.OPENINGS", name: "openings", type: "checkbox", isChecked: true },
  { label: "LOCATION", name: "location", type: "checkbox", isChecked: true },
  { label: "BUDGET", name: "budget", type: "checkbox", isChecked: true },
  { label: "RECRUITER", name: "recruiter", type: "checkbox", isChecked: true },
  { label: "Job Type", name: "jobType", type: "checkbox", isChecked: true },
  { label: "Work Mode", name: "workMode", type: "checkbox", isChecked: true },
  { label: "JOB LINK'S", name: "jobLink", type: "checkbox", isChecked: true },
  { label: "HIRING DUE IN", name: "hiringDueIn", type: "checkbox", isChecked: true },
  { label: "JOB STATUS", name: "status", type: "checkbox", isChecked: true },
]

export const CandidatesEdit: CreateJob[] = [
  { label: "JOB ID", name: "jobId", type: "checkbox", isChecked: true },
  { label: "JOB TITLE", name: "jobTitle", type: "checkbox", isChecked: true },
  { label: "NO.OF.APPLICATIONS", name: "noOfApp", type: "checkbox", isChecked: true },
  { label: "LOCATION", name: "location", type: "checkbox", isChecked: true },
  { label: "RECRUITER", name: "recruiter", type: "checkbox", isChecked: true },
];

export const InterviewsEdit: CreateJob[] = [
  { label: "JOB ID", name: "jobId", type: "checkbox", isChecked: true },
  { label: "COMPANY NAME", name: "companyName", type: "checkbox", isChecked: true },
  { label: "JOB TITLE", name: "jobTitle", type: "checkbox", isChecked: true },
  { label: "NUMBER OF APPLICANTS", name: "noOfInterviewApp", type: "checkbox", isChecked: true },
  { label: "HIRING FLOW", name: "hiringFlow", type: "checkbox", isChecked: true },
];

export const CandidatesDetailEdit: CreateJob[] = [
  { label: "FIRST NAME", name: "firstName", type: "checkbox", isChecked: true },
  { label: "LAST NAME", name: "lastName", type: "checkbox", isChecked: true },
  { label: "GENDER", name: "gender", type: "checkbox", isChecked: true },
  { label: "LOCATION", name: "currentLocation", type: "checkbox", isChecked: true },
  { label: "EMAIL", name: "email", type: "checkbox", isChecked: true },
  { label: "PHONE NUMBER", name: "mobile", type: "checkbox", isChecked: true },
  { label: "DATE OF BIRTH", name: "dob", type: "checkbox", isChecked: true },
  { label: "Hiring Stage", name: "status", type: "checkbox", isChecked: true },
  { label: "Latest Feedback", name: "latestFeedback", type: "checkbox", isChecked: true },
  { label: "Create Interview", name: "createInterview", type: "checkbox", isChecked: true },
  { label: "Create Assessment", name: "createAssessment", type: "checkbox", isChecked: true },
  { label: "Resume", name: "resume", type: "checkbox", isChecked: true },
];
