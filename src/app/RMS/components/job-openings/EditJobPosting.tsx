import { countHandler } from '@/redux/slice/jobPostingSlice';
import { useAppDispatch, useAppSelector } from '@/redux/store';
import { ChevronLeft } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { IoClose } from 'react-icons/io5';
import { createJobData } from '@/constants/SelectionData';
// import SelectionFields from '../common/SelectionFields';
import ButtonComponent from '../common/ButtonComponent';
import { FaPlus } from 'react-icons/fa6';
// import { RiDeleteBin6Line } from 'react-icons/ri';
// import Select from 'react-select';
// import { Checkbox } from '../ui/checkbox';
import EditFields from '../common/EditFields';
import { setEditFieldData } from '@/redux/slice/editFieldSlice';

const fieldTypeData = [
  { label: 'Text Box', value: 'text' },
  { label: 'Calander', value: 'date' },
  { label: 'Pick List', value: 'select' },
  { label: 'Multi Pick List', value: 'multiSelect' },
  { label: 'File Upload', value: 'file' }
];

function EditJobPosting() {
  // const [jobData, setJobData] = useState(createJobData);
  const { jobData } = useAppSelector((store) => store?.editFieldData);
  console.log('🚀 ~ EditJobPosting ~ jobData:', jobData);

  const dispatch = useAppDispatch();

  useEffect(() => {
    if (jobData?.length === 0) {
      dispatch(setEditFieldData(createJobData));
    }
  }, [jobData])


  // const handleChange = (e: any, index?: number) => {
  //   const { name, value } = e.target;
  //   setFormData((prev) => ({
  //     ...prev,
  //     [e.target.name]: e.target.value
  //   }));

  //   if (index !== undefined) {
  //     const updatedJobData = [...jobData]; // Clone the array
  //     updatedJobData[index] = {
  //       ...updatedJobData[index],
  //       [name]: value // Update the specific field
  //     };
  //     setJobData(updatedJobData);
  //   }
  // };

  const handleChange = (e: any, index?: number) => {
    const { name, value } = e.target;

    if (index !== undefined) {
      const updatedJobData = [...jobData];
      const updatedItem = { ...updatedJobData[index], [name]: value };

      if (name === 'label') {
        // Label: Capitalize first letter only
        const formattedLabel = value.charAt(0).toUpperCase() + value.slice(1);

        // Name: camelCase (capitalize each word after first)
        const camelCaseName = value
          .trim()
          .split(/\s+/)
          .map((word: string, index: number) =>
            index === 0
              ? word.toLowerCase()
              : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
          )
          .join('')
          .replace(/[^a-zA-Z0-9]/g, '');

        updatedItem.label = formattedLabel;
        updatedItem.name = camelCaseName;
      }

      updatedJobData[index] = updatedItem;
      dispatch(setEditFieldData(updatedJobData));
    }
  };

  const handleCheckedChange = (value: any, index?: number, name?: string) => {
    if (index !== undefined && name) {
      const updatedJobData = [...jobData]; // Clone the array
      updatedJobData[index] = {
        ...updatedJobData[index],
        [name]: value // Update the specific field
      };
      dispatch(setEditFieldData(updatedJobData));
    }
  };

  const handleSelectChange = (
    fieldName: string,
    selectedOption: any,
    index: number
  ) => {
    if (index !== undefined) {
      const updatedJobData = [...jobData]; // Clone the array
      updatedJobData[index] = {
        ...updatedJobData[index],
        [fieldName]: selectedOption?.value // Update the specific field
      };
      dispatch(setEditFieldData(updatedJobData));
    }
  };

  const handelOnAdd = () => {
    dispatch(setEditFieldData([
      ...jobData,
      {
        label: '',
        name: '',
        type: 'text',
        isChecked: true,
        mandator: true
      }
    ]));
  };

  const handleRemove = (index: number) => {
    const updatedJobData = jobData?.filter((i, j) => j !== index);
    dispatch(setEditFieldData(updatedJobData));
  };

  const handleTextKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!/^[a-zA-Z\s]*$/.test(e.key) && e.key !== 'Backspace') {
      e.preventDefault();
    }
  };

  const handleSave = () => {
    const names = jobData.map((item) => item.name?.trim());

    const nameSet = new Set(names);
    const hasDuplicateNames = nameSet.size !== names.length;

    if (hasDuplicateNames) {
      alert(
        'Duplicate field names are not allowed. Please ensure each name is unique.'
      );
      return;
    }

    dispatch(setEditFieldData(jobData));
    dispatch(countHandler(1));

    console.log('jobData', jobData);
  };

  return (
    <div className='bg-white md:p-8 relative rounded-[30px] p-4 m-4'>
      <div className='absolute -top-1 right-0 bg-[#F8F9FD] rounded-full p-2 cursor-pointer' onClick={() => dispatch(countHandler(1))}>
        <IoClose color='black' size={28} className='' />
      </div>
      <div className='p-2'>
        {/* Header with back button and next button */}
        <div className='flex items-center justify-between mb-6'>
          <button data-ui="button"
            className='flex items-center gap-3'
            onClick={() => dispatch(countHandler(1))}
          >
            <ChevronLeft
              className='mt-0.5 bg-[#E0E7FF] text-[#4F46E5] rounded-[5px] p-0.5'
              size={25}
            />
            <span className='text-xl font-medium'>Edit Job Posting</span>
          </button>
        </div>

        {/* <>
          {jobData?.map((item, index) => {
            const type = fieldTypeData?.filter(
              (i) => i?.value === item.type
            )[0];
            return (
              <div
                key={index}
                className='flex items-center justify-around w-full gap-12 p-4'
              >
                <p>{index + 1}.</p>
                <Checkbox
                  checked={item?.isChecked}
                  name='isChecked'
                  onCheckedChange={(e) =>
                    handleCheckedChange(e, index, 'isChecked')
                  }
                  className='flex items-center justify-center w-6 h-6 border-2 border-black'
                />

                <div className='flex flex-col gap-2'>
                  <label className='text-base font-medium'>Field Name</label>
                  <input
                    type='text'
                    name='label'
                    value={item.label}
                    onChange={(e) => handleChange(e, index)}
                    onKeyDown={handleTextKeyDown}
                    className={`outline-none w-full text-lg border border-[#DDDBDB] rounded-[10px] px-6 py-2.5 min-w-[275px]`}
                  />
                </div>
                <div className='flex flex-col gap-2'>
                  <label className='text-base font-medium'>Field Type</label>
                  <Select
                    name='type'
                    value={type}
                    isDisabled={jobData[index]?.label === ''}
                    onChange={(option) =>
                      handleSelectChange('type', option, index)
                    }
                    options={fieldTypeData}
                    classNamePrefix='react-select'
                    styles={{
                      control: (base) => ({
                        ...base,
                        width: '300px',
                        border: '1px solid #DDDBDB',
                        borderRadius: '10px',
                        padding: '4px 0px',
                        boxShadow: 'none',
                        ':hover': {
                          borderColor: '#DDDBDB'
                        }
                      })
                    }}
                  />
                </div>
                <div className='flex flex-col gap-2'>
                  <SelectionFields
                    label='Values'
                    name={'value'}
                    disabled={jobData[index]?.label === ''}
                    options={item?.options}
                    value={
                      item?.type === 'multiSelect' || item?.type === 'select'
                        ? item?.options?.filter(
                            (i) => i?.value === item?.value
                          )?.[0]
                        : item?.value
                    }
                    type={item.type}
                    onChange={(e) => {
                      item?.type === 'multiSelect' || item?.type === 'select'
                        ? handleSelectChange('value', e, index)
                        : handleChange(e, index);
                    }}
                  />
                </div>
                <div className='flex flex-col items-center gap-2'>
                  <label className='text-base font-medium'>Mandator</label>
                  <Checkbox
                    checked={item?.mandator}
                    name='mandator'
                    onCheckedChange={(e) =>
                      handleCheckedChange(e, index, 'mandator')
                    }
                    className='border-2 border-[#5F65FA] flex items-center justify-center w-6 h-6 text-[#5F65FA]'
                  />
                </div>
                <button className='border border-[#DB0404] rounded-lg px-2 py-1.5'>
                  <RiDeleteBin6Line
                    color='#DB0404'
                    onClick={() => handleRemove(index)}
                  />
                </button>
              </div>
            );
          })}
        </> */}

        {jobData.map((item, index) => (
          <EditFields
            key={index}
            index={index}
            item={item}
            fieldTypeData={fieldTypeData}
            handleCheckedChange={handleCheckedChange}
            handleChange={handleChange}
            handleSelectChange={handleSelectChange}
            handleRemove={handleRemove}
            handleTextKeyDown={handleTextKeyDown}
          />
        ))}

        <div className='py-4'>
          <ButtonComponent
            text='ADD'
            icon={<FaPlus />}
            bgColor='bg-[#5F65FA]'
            color='text-white'
            onClick={() => handelOnAdd()}
          />
        </div>

        <div className='flex items-center justify-center gap-3 p-4'>
          <button data-ui="button" data-variant="primary"
            className='bg-[#5F65FA] flex justify-center items-center text-lg text-white gap-2 px-8 py-2 rounded-[10px]'
            onClick={handleSave}
          >
            Save
          </button>
          <button data-ui="button"
            className='flex justify-center items-center border border-[#5F65FA] text-lg text-[#5F65FA] gap-2 px-8 py-2 rounded-[10px]'
            onClick={() => dispatch(countHandler(1))}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default EditJobPosting;
