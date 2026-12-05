// import type React from "react"

// interface LocationProps {
//   location: string
// }

// const Location: React.FC<LocationProps> = ({ location }) => {
//   return (
//     <div className="flex items-center">
//       <span className="text-sm text-gray-700 max-w-[120px] truncate" title={location}>
//         {location}
//       </span>
//     </div>
//   )
// }

// export default Location

import { formatLocation } from '@/components/CommonData';
import React from 'react';
import { FaLocationDot } from "react-icons/fa6";

interface LocationProps {
  location: any;
}

const Location: React.FC<LocationProps> = ({ location }) => {
  return (
    <div className="flex items-center text-sm">
      {location ? <>
        <FaLocationDot className="mr-1" size={18} fill='var(--ac-end,#6366f1)' />
        <span>{location}</span>
      </> : <div className="flex items-center gap-2">
        <span className="text-2xl text-gray-500">-</span>
      </div>
      }
    </div>
  );
};

export default Location;