import React from 'react';
import { Button } from '@/components/ui/button';
import FilterSection from './FilterSection';

export interface FilterOption {
  id: string;
  label: string;
  count: number;
  checked: boolean;
}

interface FilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: () => void;
  preferenceOptions: FilterOption[];
  statusOptions: FilterOption[];
  onPreferenceChange: (id: string, checked: boolean) => void;
  onStatusChange: (id: string, checked: boolean) => void;
}

const FilterModal: React.FC<FilterModalProps> = ({
  isOpen,
  onClose,
  onApply,
  preferenceOptions,
  statusOptions,
  // onPreferenceChange,
  // onStatusChange
}) => {
  if (!isOpen) return null;

  return (
    <div className='fixed z-50 flex items-center justify-center top-20 lg:hidden'>
      {/* Modal Panel */}
      <div className='w-80 bg-[#F8F9FD] rounded-lg shadow-[0_4px_6px_rgba(0,0,0,0.25)] max-h-[90vh] p-4'>
        {/* Header */}
        <div className='flex items-center justify-between pb-3 mb-4 border-b'>
          <h2 data-ui="section-title" className='text-xl font-semibold text-indigo-600'>Filter</h2>
          <button data-ui="button"
            onClick={onClose}
            className='text-xl text-gray-500 hover:text-gray-700'
          >
            &times;
          </button>
        </div>

        {/* Content */}
        <div className='flex flex-col gap-4'>
          <FilterSection
            title='preference'
            options={preferenceOptions}
            isScroll={true}
          // onChange={onPreferenceChange}
          />

          <FilterSection
            title='status'
            options={statusOptions}
            isScroll={true}
          // onChange={onStatusChange}
          />

          <Button
            onClick={onApply}
            className='w-full bg-[#4F46E5] text-white font-medium py-2'
          >
            APPLY
          </Button>
        </div>
      </div>
    </div>
  );
};

export default FilterModal;
