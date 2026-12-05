import React from 'react';
import { HiringFlow as HiringFlowType } from '@/types/tableTypes';

interface HiringFlowProps {
  flow: string;
}

const HiringFlow: React.FC<HiringFlowProps> = ({ flow }) => {
  return (
    <>
      {flow ? <div className='flex items-center space-x-2 text-xs'>
        {flow?.includes("L1") && <span className='px-2 py-1 text-white bg-blue-500 rounded'>
          L1 {/* {flow?.r} */}
        </span>}
        {flow?.includes("L2") && <span className='px-2 py-1 text-white bg-indigo-500 rounded'>
          L2 {/* {flow?.l} */}
        </span>}
        {flow?.includes("L3") && <span className='px-2 py-1 text-white bg-purple-500 rounded'>
          L3 {/* {flow?.i} */}
        </span>}
        {flow?.includes("L4") &&
          <span className='px-2 py-1 text-white bg-green-500 rounded'>
            L4 {/* {flow?.h} */}
          </span>
        }
      </div> :
        <span className='text-gray-500'>-</span>
      }
    </>
  );
};

export default HiringFlow;
