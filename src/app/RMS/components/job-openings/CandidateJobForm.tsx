import React, { useEffect, useState } from 'react';
import SelectionFields from '../common/SelectionFields';
import { candidateFormDetails } from '@/constants/SelectionData';
import { useAppDispatch, useAppSelector } from '@/redux/store';
import { IoClose } from 'react-icons/io5';
import { countHandler, jobHandler } from '@/redux/slice/jobPostingSlice';
import { ChevronLeft, Trash2 } from 'lucide-react';
import {
  FaCommentDots,
  FaEnvelope,
  FaFacebook,
  FaLinkedin,
  FaPlus,
  FaWhatsapp
} from 'react-icons/fa6';
import SuccessModal from '../common/SuccessModal';
import PreviewModal from '../PreviewModal';
import ButtonComponent from '../common/ButtonComponent';
import AddQuestionModal from './AddQuestionModal';
import { setEditCandidateData } from '@/redux/slice/editCandidateSlice';
import { toast } from 'react-toastify';
import { useCreateJobCandidateMutation, useCreateJobOpeningMutation, useCreateJobPostingMutation } from '@/redux/services/jobOpeningsApi';
import { setEditFieldData } from '@/redux/slice/editFieldSlice';
import { useRouter } from 'next/navigation';
import { getUserID } from '@/lib/auth.util';
import Image from 'next/image';

const socialIcons = [
  {
    icon: <FaWhatsapp color='white' size={28} />,
    link: 'https://wa.me/?text=Check+this+job',
    bgColor: '#25D366'
  },
  {
    icon: <FaLinkedin color='white' size={28} />,
    link: 'https://linkedin.com',
    bgColor: '#0A66C2'
  },
  // {
  //   icon: <FaFacebook color='white' size={28} />,
  //   link: 'https://facebook.com',
  //   bgColor: '#1877F2'
  // },
  {
    icon: <Image src="/naukri.png" alt='naukri' height={45} width={45} className='rounded-full h-[60px] w-[60px] bg-[#265df6] p-2.5' />,
    link: 'mailto:?subject=Check this job',
  },
  {
    icon: <FaEnvelope color='white' size={28} />,
    link: 'mailto:?subject=Check this job',
    bgColor: '#1DA1F2'
  },
  // {
  //   icon: <FaCommentDots color='white' size={28} />,
  //   link: '#',
  //   bgColor: '#0047AB'
  // }
];

function CandidateJobForm() {
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [candidateId, setCandidateId] = useState<number>(0);
  const [isPreview, setIsPreview] = useState<boolean>(false);
  const [isAddQuestion, setIsAddQuestion] = useState<boolean>(false);
  const router = useRouter()
  const dispatch = useAppDispatch();
  const { jobPostData } = useAppSelector((store) => store?.jobPosting);
  const { jobData } = useAppSelector((store) => store?.editFieldData);
  const { candidateData } = useAppSelector((store) => store?.editCandidateData);
  const [createJobOpening, { isLoading }] = useCreateJobOpeningMutation();
  const [createJobCandidate, { isLoading: isCandidateLoading }] = useCreateJobCandidateMutation()
  const [questions, setQuestions] = useState<any>([]);

  useEffect(() => {
    if (candidateData?.length === 0) {
      dispatch(setEditCandidateData(candidateFormDetails));
    }
  }, [candidateData])

  const handleChange = (name: string, value: any) => {
    const exists = candidateData.some((field: { name: string }) => field.name === name);

    const updatedJobData = exists
      ? candidateData.map((field: { name: string }) =>
        field.name === name ? { ...field, value } : field
      )
      : [...candidateData, { name, value }];
    dispatch(setEditCandidateData(updatedJobData));

    // ✅ Remove error for this field
    setErrors((prevErrors) => {
      if (!prevErrors[name]) return prevErrors; // no change
      const updated = { ...prevErrors };
      delete updated[name];
      return updated;
    });
  };

  // const handelOnSubmit = () => {
  // const newErrors: { [key: string]: string } = {};

  // candidateData
  //   .filter((field) => field.isChecked)
  //   .filter((field) => field.mandator)
  //   .forEach((field) => {
  //     const { name, value, type, label } = field;

  //     // Validate empty string
  //     if (
  //       (type === 'text' || type === 'select' || type === 'file' || type === 'date' || type === 'email') &&
  //       (!value || String(value).trim().length === 0)
  //     ) {
  //       newErrors[name] = `${label} is required`;
  //     }

  //     // Email format check
  //     if (type === 'email') {
  //       const emailRegex = /^[\w-]+(\.[\w-]+)*@([a-z\d]+(-[a-z\d]+)*\.)+[a-z]{2,}$/i;
  //       if (!emailRegex.test(String(value).trim())) {
  //         newErrors[name] = `${label} must be a valid email`;
  //       }
  //     }

  //     // Validate array (multiSelect)
  //     if (type === 'multiSelect' && (!value || value.length === 0)) {
  //       newErrors[name] = `${label} must have at least one option`;
  //     }
  //   });

  // setErrors(newErrors);

  // If no errors, move to next step
  // if (Object.keys(newErrors).length === 0) {
  // setIsOpen(true)
  // }                  
  // };

  const handelOnSubmit = async () => {
    // If candidateData exists but no fields are checked, show error toast
    if (candidateData.length > 0 && candidateData.filter((field: any) => field.isChecked).length === 0) {
      toast.error('Please add candidate form details fields.');
      return;
    }

    try {
      // First create the job opening
      const jobOpeningResponse = await createJobOpening({
        jobTitle: jobPostData?.jobTitle,
        companyName: jobPostData?.companyName,
        location: jobPostData?.location,
        jobDescription: jobPostData?.jobDescription,
        noOfOpenings: jobPostData?.noOfOpenings,
        budget: jobPostData?.budget,
        recruiter: jobPostData?.recruiter,
        jobLink: jobPostData?.jobLink,
        hiringDueDate: jobPostData?.hiringDueDate,
        hiringFlow: jobPostData?.hiringFlow,
        workMode: jobPostData?.workMode,
        jobType: jobPostData?.jobType,
        status: jobPostData?.status,
        extraFields: jobData,
        createdBy: getUserID()
      }).unwrap()

      console.log("🚀 ~ handelOnSubmit ~ jobOpeningResponse:", jobOpeningResponse)
      // // Then create the job posting with the job opening ID
      // if (jobOpeningResponse?.data) {
      //   const jobPostingResponse = await createJobPosting({
      //     jobOpeningId: jobOpeningResponse.data.id,
      //     extraField: jobData
      //   }).unwrap();
      //   console.log("🚀 ~ handelOnSubmit ~ jobPostingResponse:", jobPostingResponse)

      if (jobOpeningResponse?.data) {
        const jobPostingResponse = await createJobCandidate({
          jobOpeningId: jobOpeningResponse.data.id,
          extraField: candidateData,
          questions: questions
        }).unwrap();

        if (jobPostingResponse) {
          setCandidateId(jobOpeningResponse.data.id);
          setIsOpen(true);

        }
      }
      // }
    } catch (error: any) {
      toast.error(error?.data?.message || 'Failed to create job');
    }
  };

  const handleDeleteQuestion = (index: number) => {
    setQuestions((prevQuestions: any) => prevQuestions.filter((_: any, i: number) => i !== index));
  };

  return (
    <div className='bg-white md:p-8 relative rounded-[30px] p-4 m-4'>
      <div className='absolute -top-1 right-0 bg-[#F8F9FD] rounded-full p-2 cursor-pointer' onClick={() => router.push("/job-openings")}>
        <IoClose color='black' size={28} className='' />
      </div>
      <div className='p-2 pb-8 border-b'>
        {/* Header with back button and next button */}
        <div className='flex flex-wrap items-center justify-between gap-5 mb-6'>
          <button data-ui="button"
            className='flex items-center gap-3'
            onClick={() => dispatch(countHandler(1))}
          >
            <ChevronLeft
              className='mt-0.5 bg-[#E0E7FF] text-[#4F46E5] rounded-[5px] p-0.5'
              size={25}
            />
            <span className='text-xl font-medium'>Candidate Form Details</span>
          </button>
          <div className='flex items-center gap-3'>
            <button data-ui="button"
              className='flex justify-center items-center border border-[#B8B6B6] text-lg text-[#242424] gap-2 px-8 py-2 rounded-[10px]'
              onClick={() => setIsPreview(true)}
            >
              Preview
            </button>
            <button data-ui="button"
              className='flex justify-center items-center border border-[#5F65FA] text-lg text-[#5F65FA] gap-2 px-8 py-2 rounded-[10px]'
              onClick={() => dispatch(countHandler(4))}
            >
              Edit
            </button>
            <button data-ui="button" data-variant="primary"
              className='bg-[#5F65FA] flex justify-center items-center text-lg text-white gap-2 px-8 py-2 rounded-[10px]'
              // onClick={() => handelOnSubmit()}
              onClick={() => setIsPreview(true)}
            >
              Get Job Link
            </button>
          </div>
        </div>
        <PreviewModal isLoading={isLoading || isCandidateLoading} questions={questions} candidateData={candidateData} isPreview={isPreview} setIsPreview={setIsPreview} handelOnSubmit={handelOnSubmit} />

        <div className='grid items-center grid-cols-1 md:gap-4 xl:gap-10 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'>
          {candidateData?.length > 0
            ? candidateData
              ?.filter((field: { isChecked: boolean }) => field.isChecked) // Filter fields with isChecked: true
              .map((field: any) => {
                return (
                  <SelectionFields
                    key={field.name}
                    label={field.label}
                    name={field.name}
                    error={errors[field.name] || ''}
                    type={field.type}
                    value={field.value}
                    options={field?.options}
                    onChange={(e: any) => {
                      const value =
                        field.type === 'select' ||
                          field.type === 'multiSelect' || field.type === 'date'
                          ? e
                          : field.type === 'file'
                            ? e.target.files[0]
                            : e.target.value;

                      handleChange(field.name, value);
                    }}
                  />
                );
              })
            : null /* candidateFormDetails
              ?.filter((field) => field.isChecked)
              .map((field) => {
                return (
                  <SelectionFields
                    key={field.name}
                    label={field.label}
                    name={field.name}
                    type={field.type}
                    value={formData[field.name]}
                    options={field?.options}
                    onChange={(e: any) => {
                      const value =
                        field.type === 'select'
                          ? e
                          : field.type === 'file'
                            ? e.target.files[0]
                            : e.target.value;

                      handleChange(field.name, value);
                    }}
                  />
                );
              }) */}
        </div>
        <SuccessModal
          isOpen={isOpen}
          setIsOpen={setIsOpen}
          title='success!'
          description='The job has been successfully created.'
          showCopyLink={true}
          shareOptions={true}
          socialIcons={socialIcons}
          candidateId={candidateId}
        />
      </div>



      <AddQuestionModal
        isAddQuestion={isAddQuestion}
        setIsAddQuestion={setIsAddQuestion}
        questions={questions}
        setQuestions={setQuestions}
      />
      {questions?.length > 0 && <div className='mt-8'>
        <div className='flex flex-wrap items-center justify-between gap-5 mb-6'>
          <h2 data-ui="section-title" className='text-xl font-medium'>Questions :</h2>
        </div>
        <div className=''>
          {questions?.map((question: any, index: number) => (
            <div key={index} className='p-2 mb-2 border rounded-lg'>
              <div className='flex items-center justify-between'>
                <h3 className='text-lg font-semibold'>{index + 1}. {question.question}</h3>
                <Trash2 color='red' className='cursor-pointer' onClick={() => handleDeleteQuestion(index)} />
              </div>
              <p className='text-sm text-gray-600'>{question.answer}</p>
            </div>
          ))}
        </div>
      </div>}
      <div className='py-10'>
        <ButtonComponent
          text='Add Question'
          onClick={() => setIsAddQuestion(true)}
          icon={<FaPlus />}
          bgColor='bg-indigo-600'
          color='text-white'
        />
      </div>
    </div>
  );
}

export default CandidateJobForm;
