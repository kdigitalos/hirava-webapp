import React from 'react';
import { IoIosTrendingUp, IoIosTrendingDown } from "react-icons/io";

type AnalyticsData = {
  title: string;
  timePeriod: string;
  percentageIncrease: string;
  isIncrease: boolean;
  total: string;
  totalColor: string;
};

type AnalyticsCardProps = {
  analyticsData: AnalyticsData;
};

const AnalyticsCard: React.FC<AnalyticsCardProps> = ({ analyticsData }) => {
  return (
    <div className='flex justify-between items-center text-white shadow-[0_4px_6px_rgba(0,0,0,0.25)] rounded-[10px] p-4 gap-4'>
      <div className='flex flex-col gap-3'>
        <h1 data-ui="title" className='font-bold md:text-xl text-sm text-[#242424]'>{analyticsData.title}</h1>
        <p className='md:text-lg text-sm text-[#242424]'>{analyticsData.timePeriod}</p>
        <p className='text-[#00D182] text-sm flex gap-2 items-center'>
          {analyticsData.isIncrease ? <IoIosTrendingUp size={18} /> : <IoIosTrendingDown size={18} />}
          {analyticsData.percentageIncrease}
        </p>
      </div>
      <div>
        <h1 data-ui="title" className={`font-bold md:text-[55px] text-4xl ${analyticsData.totalColor}`}>
          {analyticsData.total}
        </h1>
      </div>
    </div>
  );
};

export default AnalyticsCard;
