import React from 'react';
import FilterOption from './FilterOption';

export interface FilterItem {
  label: string;
  count: number;
  checked: boolean;
  id: string;
}

interface FilterSectionProps {
  title: 'preference' | 'status' | 'Job Type' | 'Work Mode' | 'Interview Status';
  options: FilterItem[];
  isScroll?: boolean;
  handleFilterChange?: (id: string, type: 'preference' | 'status' | 'Job Type' | 'Work Mode' | 'Interview Status') => void;

}

const FilterSection = ({ title, options, isScroll = false, handleFilterChange }: FilterSectionProps) => {
  return (
    <div className="mb-2">
      <h3 className="mb-2 text-sm font-medium capitalize">{title}</h3>
      <div className={`space-y-0.5 ${isScroll ? 'max-h-[25vh] overflow-y-auto pr-3' : ''}`}>
        {options?.map((option) => (
          <FilterOption
            title={title}
            key={option?.id}
            id={option?.id}
            label={option?.label}
            count={option?.count}
            fchecked={option?.checked}
            handleFilterChange={handleFilterChange}
          />
        ))}
      </div>
    </div>
  );
};

export default FilterSection;