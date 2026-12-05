import { countHandler } from '@/redux/slice/jobPostingSlice';
import { useAppDispatch, useAppSelector } from '@/redux/store';
import { ChevronLeft } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { IoClose } from 'react-icons/io5';
import { candidateFormDetails } from '@/constants/SelectionData';
// import SelectionFields from '../common/SelectionFields';
import ButtonComponent from '../common/ButtonComponent';
import { FaPlus } from 'react-icons/fa6';
// import { RiDeleteBin6Line } from 'react-icons/ri';
// import Select from 'react-select';
// import { Checkbox } from '../ui/checkbox';
import EditFields from '../common/EditFields';
// import { setEditFieldData } from '@/redux/slice/editFieldSlice';
import { setEditCandidateData } from '@/redux/slice/editCandidateSlice';

const fieldTypeData = [
  { label: 'Text Box', value: 'text' },
  { label: 'Calander', value: 'date' },
  { label: 'Pick List', value: 'select' },
  { label: 'Multi Pick List', value: 'multiSelect' },
  { label: 'File Upload', value: 'file' }
];

function EditCandidate() {
  // const [candidateData, setCandidateData] = useState(candidateFormDetails);
  const dispatch = useAppDispatch();

  const { candidateData } = useAppSelector((store) => store?.editCandidateData);
  console.log('🚀 ~ EditJobPosting ~ candidateData:', candidateData);

  useEffect(() => {
    if (candidateData?.length === 0) {
      dispatch(setEditCandidateData(candidateFormDetails));
    }
  }, [])



  const handleChange = (e: any, index?: number) => {
    const { name, value } = e.target;

    if (index !== undefined) {
      const updatedJobData = [...candidateData];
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
      dispatch(setEditCandidateData(updatedJobData));
    }
  };

  const handleCheckedChange = (value: any, index?: number, name?: string) => {
    if (index !== undefined && name) {
      const updatedJobData = [...candidateData]; // Clone the array
      updatedJobData[index] = {
        ...updatedJobData[index],
        [name]: value // Update the specific field
      };
      dispatch(setEditCandidateData(updatedJobData));
    }
  };

  const handleSelectChange = (
    fieldName: string,
    selectedOption: any,
    index: number
  ) => {
    if (index !== undefined) {
      const updatedJobData = [...candidateData]; // Clone the array
      updatedJobData[index] = {
        ...updatedJobData[index],
        [fieldName]: selectedOption?.value // Update the specific field
      };
      dispatch(setEditCandidateData(updatedJobData))
    }
  };

  const handelOnAdd = () => {
    dispatch(setEditCandidateData([
      ...candidateData,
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
    const updatedJobData = candidateData?.filter((i, j) => j !== index);
    dispatch(setEditCandidateData(updatedJobData));
  };

  const handleTextKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!/^[a-zA-Z\s]*$/.test(e.key) && e.key !== 'Backspace') {
      e.preventDefault();
    }
  };

  // const handleSave = () => {
  //   const names = candidateData.map((item) => item.name?.trim());

  //   const nameSet = new Set(names);
  //   const hasDuplicateNames = nameSet.size !== names.length;

  //   if (hasDuplicateNames) {
  //     alert(
  //       'Duplicate field names are not allowed. Please ensure each name is unique.'
  //     );
  //     return;
  //   }

  //   dispatch(setEditCandidateData(candidateData));
  //   dispatch(countHandler(2));

  //   console.log('candidateData', candidateData);
  // };

  const handleSave = () => {
    // Check for empty label or type
    const hasEmptyFields = candidateData.some(
      (item) => !item.label?.trim() || !item.type?.trim()
    );

    if (hasEmptyFields) {
      alert('Please fill out all fields. Label and Type are required.');
      return;
    }

    // Check for duplicate field names
    const names = candidateData.map((item) => item.name?.trim());
    const nameSet = new Set(names);
    const hasDuplicateNames = nameSet.size !== names.length;

    if (hasDuplicateNames) {
      alert(
        'Duplicate field names are not allowed. Please ensure each name is unique.'
      );
      return;
    }

    // If everything is fine, dispatch the action to save the data to Redux
    dispatch(setEditCandidateData(candidateData));
    dispatch(countHandler(2));

    console.log('candidateData', candidateData); // Optionally log the candidateData
  };

  return (
    <div className='bg-white md:p-8 relative rounded-[30px] p-4 m-4'>
      <div className='absolute -top-1 right-0 bg-[#F8F9FD] rounded-full p-2 cursor-pointer' onClick={() => dispatch(countHandler(2))}>
        <IoClose color='black' size={28} className='' />
      </div>
      <div className='p-2'>
        {/* Header with back button and next button */}
        <div className='flex items-center justify-between mb-6'>
          <button data-ui="button"
            className='flex items-center gap-3'
            onClick={() => dispatch(countHandler(2))}
          >
            <ChevronLeft
              className='mt-0.5 bg-[#E0E7FF] text-[#4F46E5] rounded-[5px] p-0.5'
              size={25}
            />
            <span className='text-xl font-medium'>Candidate Form Edit</span>
          </button>
        </div>

        {candidateData.map((item, index) => (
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
            onClick={() => dispatch(countHandler(2))}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default EditCandidate;
