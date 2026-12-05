import React from 'react';
import Badge from './Badge';
import Location from './Location';
import Recruiter from './Recruiter';
import DynamicTable from './DynamicTable';
import { useRouter } from 'next/navigation';
import { Candidate } from '@/types/tableTypes';
import { CandidatesEdit } from '@/constants/SelectionData';

interface JobApplicationsTableProps {
  data: any;
  isLoading?: boolean;
  titleCol?: any
}

const JobApplicationsTable: React.FC<JobApplicationsTableProps> = ({ data, isLoading = false, titleCol }) => {
  const router = useRouter();

  const columns = [
    { key: 'jobId', header: 'JOB ID', width: '15%' },
    { key: 'jobTitle', header: 'JOB TITLE', width: '20%' },
    {
      key: 'noOfApp',
      header: 'NO.OF.APPLICATIONS',
      width: '20%',
      render: (value: number) => <Badge value={`${value} Applications`} color="bg-blue-100 text-blue-800" />
    },
    {
      key: 'location',
      header: 'LOCATION',
      width: '20%',
      render: (value: string) => <Location location={value} />
    },
    {
      key: 'recruiter',
      header: 'RECRUITER',
      width: '25%',
      render: (value: any) => <Recruiter name={value} avatar={value?.avatar} />
    },
  ];

  const updateColums = columns.filter((col) => {
    const isChecked = (titleCol?.length > 0 ? titleCol : CandidatesEdit)?.filter((item: any) => item.name === col.key)[0]?.isChecked
    return isChecked
  })


  const handleRowClick = (row: any) => {
    const rowId = row?.id
    router.push(`/candidates/${rowId}`);
  };

  return (
    <DynamicTable
      columns={updateColums}
      data={data}
      headerClassName="bg-indigo-500 text-white text-nowrap"
      cellClassName="px-4 py-3"
      onRowClick={handleRowClick}
      uniqueIdField="id"
      isLoading={isLoading}
    />
  );
};

export default JobApplicationsTable;