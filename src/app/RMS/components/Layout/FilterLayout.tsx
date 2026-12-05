import React from 'react'
import JobFilterPanel from '../common/filter/JobFilterPanel'

interface FilterLayoutProps {
  children: React.ReactNode;
  setJobFilter?: any;
}

const FilterLayout: React.FC<FilterLayoutProps> = ({ children, setJobFilter }) => {
  return (
    <div className="w-full mt-4 min-w-0">
      <details className="workspace-filters">
        <summary>Filters</summary>
        <JobFilterPanel setJobFilter={setJobFilter} />
      </details>

      {/* Main content */}
      <div className="w-full min-w-0">
        {children}
      </div>
    </div>
  )
}

export default FilterLayout
