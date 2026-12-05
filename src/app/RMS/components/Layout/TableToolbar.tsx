import React, { useState } from 'react';
import { FaSearch } from 'react-icons/fa';
import { TbFilterPlus } from 'react-icons/tb';
import FilterModal, { FilterOption } from '../common/filter/FilterModal';

interface TableToolbarProps {
  onSearchChange?: (value: string) => void;
  children?: React.ReactNode;
  filter?: boolean;
}

const TableToolbar: React.FC<TableToolbarProps> = ({
  onSearchChange,
  children,
  filter = true
}) => {
  const [showFilterModal, setShowFilterModal] = useState(false);

  const [preferenceOptions, setPreferenceOptions] = useState<FilterOption[]>([
    { id: 'all', label: 'All Candidates', count: 20, checked: true },
    { id: 'hired', label: 'Hired Candidates', count: 22, checked: false },
    { id: 'recent', label: 'Recent Candidates', count: 22, checked: false },
    { id: 'top-rated', label: 'Top Rated Candidates', count: 25, checked: false },
    { id: 'invitation-expired', label: 'Invitation Expired Candidates', count: 25, checked: false },
  ]);

  const [statusOptions, setStatusOptions] = useState<FilterOption[]>([
    { id: 'upcoming', label: 'Upcoming', count: 22, checked: true },
    { id: 'ongoing', label: 'Ongoing', count: 25, checked: false },
    { id: 'on-hold', label: 'On hold', count: 25, checked: false },
    { id: 'completed', label: 'Completed', count: 25, checked: false },
  ]);

  const handleFilterApply = () => {
    console.log('Applied filters:', {
      preferences: preferenceOptions.filter(opt => opt?.checked)?.map(opt => opt?.id),
      status: statusOptions.filter(opt => opt?.checked)?.map(opt => opt?.id),
    });
    setShowFilterModal(false);
  };

  const handlePreferenceChange = (id: string, checked: boolean) => {
    setPreferenceOptions(options =>
      options?.map(option =>
        option?.id === id ? { ...option, checked } : option
      )
    );
  };

  const handleStatusChange = (id: string, checked: boolean) => {
    setStatusOptions(options =>
      options?.map(option =>
        option?.id === id ? { ...option, checked } : option
      )
    );
  };

  return (
    <>
      <div className="w-full">
        <div className="rms-list-toolbar">
          {/* Left: Filter toggle + Search */}
          <div className="flex items-center w-full gap-3 sm:w-auto">
            {/* Filter Toggle Button - only visible on small screens */}
            {filter && <button data-ui="button"
              onClick={() => setShowFilterModal(true)}
              className="flex-shrink-0 p-2 transition-colors bg-indigo-100 rounded-md hover:bg-indigo-200 lg:hidden"
              aria-label="Toggle filters"
            >
              <TbFilterPlus size={20} className="text-indigo-600" />
            </button>}

            {/* Search Input */}
            <div className='rms-list-search'>
              <FaSearch />
              <input data-ui="field" type='text' className='w-full text-black bg-transparent outline-none' placeholder='Search' onChange={(e) => onSearchChange?.(e.target.value)} />
            </div>
          </div>

          {/* Right: Buttons */}
          <div className="rms-list-actions">
            {children}
          </div>
        </div>
      </div>
      {filter && showFilterModal && (
        <FilterModal isOpen={showFilterModal}
          onClose={() => setShowFilterModal(false)}
          onApply={handleFilterApply}
          preferenceOptions={preferenceOptions}
          statusOptions={statusOptions}
          onPreferenceChange={handlePreferenceChange}
          onStatusChange={handleStatusChange} />
      )}
    </>
  );
};

export default TableToolbar;
