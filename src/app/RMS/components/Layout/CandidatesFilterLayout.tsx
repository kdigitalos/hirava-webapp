import React from 'react'
import CandidatesFilterPanel from '../common/filter/CandidatesFilterPanel';

interface FilterLayoutProps {
  children: React.ReactNode;
  setCandidatesFilter?: any;
}

const CandidatesFilterLayout: React.FC<FilterLayoutProps> = ({ children, setCandidatesFilter }) => {
  return (
    <div className="flex items-start w-full mt-[25px] h-[85vh]">
      {/* Sidebar filter for desktop */}
      <div className="hidden w-full lg:w-1/6 lg:block">
        {/* <FilterComponent /> */}
        <CandidatesFilterPanel setCandidatesFilter={setCandidatesFilter} />
      </div>

      {/* Main content */}
      <div className="flex-1 w-full lg:w-10/12">
        {children}
      </div>
    </div>
  )
}

export default CandidatesFilterLayout
