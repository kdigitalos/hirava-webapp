import { ChevronLeft } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { IoClose } from 'react-icons/io5';
import SelectionFields from '../common/SelectionFields';
import { createJobData } from '@/constants/SelectionData';
import { useAppDispatch, useAppSelector } from '@/redux/store';
import { countHandler } from '@/redux/slice/jobPostingSlice';
import { setEditFieldData } from '@/redux/slice/editFieldSlice';
import { useRouter } from 'next/navigation';

function CreateJob() {
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const dispatch = useAppDispatch();
  const router = useRouter()
  const { jobData } = useAppSelector((store) => store?.editFieldData);
  const { jobPostData } = useAppSelector((store) => store?.jobPosting);
  console.log("🚀 ~ CreateJob ~ jobPostData:", jobPostData)


  useEffect(() => {
    if (jobData?.length === 0) {
      dispatch(setEditFieldData(createJobData));
    }
  }, [jobData])


  const handleChange = (name: string, value: any) => {
    const exists = jobData.some((field) => field.name === name);

    const updatedJobData = exists
      ? jobData.map((field) =>
        field.name === name ? { ...field, value } : field
      )
      : [...jobData, { name, value }];
    dispatch(setEditFieldData(updatedJobData));

    // ✅ Remove error for this field
    setErrors((prevErrors) => {
      if (!prevErrors[name]) return prevErrors; // no change
      const updated = { ...prevErrors };
      delete updated[name];
      return updated;
    });
  };

  const handelOnNext = () => {
    const newErrors: { [key: string]: string } = {};

    jobData
      .filter((field) => field.isChecked)
      .filter((field) => field.mandator)
      .forEach((field) => {
        const { name, value, type, label } = field;

        // Validate empty string
        if (
          (type === 'text' || type === 'select' || type === 'file' || type === 'date') &&
          (!value || String(value).trim().length === 0)
        ) {
          newErrors[name] = `${label} is required`;
        }

        // Validate array (multiSelect)
        if (type === 'multiSelect' && (!value || value.length === 0)) {
          newErrors[name] = `${label} must have at least one option`;
        }
      });

    setErrors(newErrors);

    // If no errors, move to next step
    if (Object.keys(newErrors).length === 0) {
      dispatch(countHandler(2));
    }
  };


  return (
    <div className='bg-white md:p-8 relative rounded-[30px] p-4 m-4'>
      <div className='absolute -top-1 right-0 bg-[#F8F9FD] rounded-full p-2 cursor-pointer' onClick={() => router.push("/job-openings")}>
        <IoClose color='black' size={28} className='' />
      </div>
      <div className='p-2'>
        {/* Header with back button and next button */}
        <div className='flex items-center justify-between mb-6'>
          <button data-ui="button"
            className='flex items-center gap-3'
            onClick={() => dispatch(countHandler(0))}
          >
            <ChevronLeft
              className='mt-0.5 bg-[#E0E7FF] text-[#4F46E5] rounded-[5px] p-0.5'
              size={25}
            />
            <span className='text-xl font-medium'>Create Job Posting</span>
          </button>
          <div className='flex items-center gap-3'>
            <button data-ui="button"
              className='flex justify-center items-center border border-[#5F65FA] text-lg text-[#5F65FA] gap-2 px-8 py-2 rounded-[10px]'
              onClick={() => dispatch(countHandler(3))}
            >
              Edit
            </button>
            <button data-ui="button" data-variant="primary"
              className='bg-[#5F65FA] flex justify-center items-center text-lg text-white gap-2 px-8 py-2 rounded-[10px]'
              onClick={() => handelOnNext()}
            >
              Next
            </button>
          </div>
        </div>

        <div className='grid items-center grid-cols-1 md:gap-4 xl:gap-10 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'>
          {/* <div className='flex flex-wrap items-center gap-12'> */}
          {jobData.length > 0
            ? jobData
              ?.filter((field) => field.isChecked)
              ?.map((field) => {
                return (
                  <SelectionFields
                    key={field.name}
                    label={field.label}
                    name={field.name}
                    type={field.type}
                    error={errors[field.name] || ''}
                    value={field.value ||
                      (field.type === 'multiSelect' ? [] : '')
                    }
                    placeholder={field.placeholder}
                    options={field.options}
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
            : null /* createJobData
              ?.filter((field) => field.isChecked)
              ?.map((field) => {
                return (
                  <SelectionFields
                    key={field.name}
                    label={field.label}
                    name={field.name}
                    type={field.type}
                    value={
                      formData[field.name] ||
                      (field.type === 'multiSelect' ? [] : '')
                    }
                    placeholder={field.placeholder}
                    options={field.options}
                    onChange={(e: any) => {
                      const value =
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
              }) */}
        </div>
      </div>
    </div>
  );
}

export default CreateJob;
