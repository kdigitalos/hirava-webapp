import React, { useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';

interface FilterOptionProps {
  label: string;
  count: number;
  fchecked: boolean;
  id: string;
  handleFilterChange?: (id: string, type: 'preference' | 'status' | 'Job Type' | 'Work Mode' | 'Interview Status') => void;
  title: 'preference' | 'status' | 'Job Type' | 'Work Mode' | 'Interview Status';
}

const FilterOption = ({ title, label, count, fchecked, id, handleFilterChange }: FilterOptionProps) => {
  const handleToggle = () => {
    if (handleFilterChange) {
      handleFilterChange(id, title);
    }
  };

  return (
    <div className="flex items-center justify-between py-2.5">
      <div className="flex items-center space-x-2 cursor-pointer select-none" onClick={handleToggle}>
        <Checkbox
          checked={fchecked}
          className={`${fchecked ? 'bg-[#4F46E5] text-white' : 'border-[#E3E2E2]'} w-5 h-5 rounded-md flex items-center justify-center pointer-events-none`}
        />
        <span
          className="text-sm font-medium leading-none cursor-pointer"
        >
          {label}
        </span>
      </div>
    </div>
  );
};

export default FilterOption;