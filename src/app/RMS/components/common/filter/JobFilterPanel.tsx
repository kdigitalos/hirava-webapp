import React from 'react';
import FilterSection, { FilterItem } from './FilterSection';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { getUserID } from '@/lib/auth.util';
// import { Check } from 'lucide-react';

// Initial filter data
const initialPreferenceFilters: FilterItem[] = [
  { id: 'all-jobs', label: 'All Jobs', count: 20, checked: true },
  { id: 'my-job-openings', label: 'My Job Openings', count: 22, checked: false },
  // { id: 'locked-jobs', label: 'Locked Jobs', count: 22, checked: false },
  // { id: 'open-jobs', label: 'Open Jobs', count: 25, checked: false },
  // { id: 'recent-job-openings', label: 'Recent Job Openings', count: 25, checked: false },
  // { id: 'remote-jobs', label: 'Remote Jobs', count: 25, checked: false },
];

const initialStatusFilters: FilterItem[] = [
  { id: 'Upcoming', label: 'Upcoming', count: 22, checked: false },
  { id: 'Ongoing', label: 'Ongoing', count: 25, checked: false },
  { id: 'On hold', label: 'On hold', count: 25, checked: false },
  { id: 'Completed', label: 'Completed', count: 25, checked: false },
];
const jobType: FilterItem[] = [
  { id: 'Full Time', label: 'Full Time', count: 22, checked: false },
  { id: 'Part Time', label: 'Part Time', count: 25, checked: false },
  { id: 'Internship', label: 'Internship', count: 25, checked: false },
  { id: 'Contract', label: 'Contract', count: 25, checked: false },
];
const workMode: FilterItem[] = [
  { id: 'Remote', label: 'Remote', count: 22, checked: false },
  { id: 'On-site', label: 'On-site', count: 25, checked: false },
  { id: 'Hybrid', label: 'Hybrid', count: 25, checked: false },
];

interface JobFilterPanelProps {
  className?: string;
  setJobFilter?: any
}

const JobFilterPanel = ({ className, setJobFilter }: JobFilterPanelProps) => {
  const [selectedFilters, setSelectedFilters] = React.useState<FilterItem[]>(initialPreferenceFilters);
  const [selectedStatus, setSelectedStatus] = React.useState<FilterItem[]>(initialStatusFilters);
  const [jobTypeFilters, setJobTypeFilters] = React.useState<FilterItem[]>(jobType);
  const [workModeFilters, setWorkModeFilters] = React.useState<FilterItem[]>(workMode);


  // Function to handle filter selection
  const handleFilterChange = (id: string, type: 'preference' | 'status' | 'Job Type' | 'Work Mode' | 'Interview Status') => {
    if (type === 'preference') {
      setSelectedFilters((prev) =>
        prev.map((filter) =>
          filter.id === id ? { ...filter, checked: !filter.checked } : filter
        )
      );
    } else if (type === 'Job Type') {
      setJobTypeFilters((prev) =>
        prev.map((filter) =>
          filter.id === id ? { ...filter, checked: !filter.checked } : filter
        )
      );
    } else if (type === 'Work Mode') {
      setWorkModeFilters((prev) =>
        prev.map((filter) =>
          filter.id === id ? { ...filter, checked: !filter.checked } : filter
        )
      );
    }
    else if (type === 'status') {
      setSelectedStatus((prev) =>
        prev.map((filter) =>
          filter.id === id ? { ...filter, checked: !filter.checked } : filter
        )
      );
    }
  }

  const handelOnApply = () => {
    const workMode = workModeFilters?.filter(item => item.checked)?.map(item => item.id)?.join(",");
    const jobType = jobTypeFilters?.filter(item => item.checked)?.map(item => item.id)?.join(",");
    const selected = selectedFilters?.filter(item => item.checked)?.map(item => item.id)?.join(",");
    const status = selectedStatus?.filter(item => item.checked)?.map(item => item.id)?.join(",");
    setJobFilter({ workMode: workMode, jobType: jobType, myJob: selected == "my-job-openings" ? getUserID() : '', status: status })
  }

  return (
    <div data-ui="surface" className={cn('bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden h-[85vh]', className)}>
      <h2 data-ui="section-title" className="text-[#5F65FA] text-center font-bold text-3xl">Filter</h2>
      <div className='flex items-center justify-center'>
        <div className='w-60 h-[5px]' style={{ background: 'linear-gradient(to right, #FFFFFF 0%, #8286F4 50%, #FFFFFF 100%)' }}>
        </div>
      </div>

      <div className="px-4 mt-4 py-2 max-h-[72vh] overflow-auto">
        <FilterSection
          title="preference"
          options={selectedFilters}
          handleFilterChange={handleFilterChange}
        />
        <FilterSection
          title="Job Type"
          options={jobTypeFilters}
          handleFilterChange={handleFilterChange}
        />
        <FilterSection
          title="Work Mode"
          options={workModeFilters}
          handleFilterChange={handleFilterChange}
        />
        <FilterSection
          title="status"
          options={selectedStatus}
          handleFilterChange={handleFilterChange}
        />
      </div>
      <Button
        className="w-full bg-[#4F46E5] text-white font-medium py-2 mt-4"
        onClick={() => handelOnApply()}
      >
        APPLY
      </Button>
    </div>
  );
};

export default JobFilterPanel;