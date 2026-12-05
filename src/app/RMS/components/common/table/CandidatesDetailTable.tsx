import React from 'react';
// import Badge from './Badge';
// import Location from './Location';
// import Recruiter from './Recruiter';
import DynamicTable from './DynamicTable';
import { useRouter } from 'next/navigation';
import { CandidateDetail } from '@/types/tableTypes';
import moment from 'moment';
import { CandidatesDetailEdit } from '@/constants/SelectionData';

interface CandidatesDetailTableProps {
    data: CandidateDetail[];
    isLoading?: boolean;
    route?: string | string[] | undefined;
    jobTitle?: string
    titleCol?: any
}

const CandidatesDetailTable: React.FC<CandidatesDetailTableProps> = ({ data, isLoading = false, route, jobTitle, titleCol }) => {
    const router = useRouter();

    const columns = [
        { key: 'firstName', header: 'FIRST NAME', width: '8%' },
        { key: 'lastName', header: 'LAST NAME', width: '8%' },
        {
            key: 'gender',
            header: 'GENDER',
            width: '5%',
            render: (value: any) => (
                <span className="px-2 py-1 text-xs font-medium text-blue-800 capitalize bg-blue-100 rounded">{value?.value}</span>
            ),
        },
        { key: 'currentLocation', header: 'LOCATION', width: '7%' },
        { key: 'email', header: 'EMAIL', width: '12%' },
        { key: 'mobile', header: 'PHONE NUMBER', width: '8%' },
        {
            key: 'dob', header: 'DATE OF BIRTH', width: '10%', render: (value: string) => (
                <span className="text-sm font-medium text-gray-700">{value ? moment(value).format('DD-MM-YYYY') : "-"}</span>
            )
        },
        {
            key: 'status', header: 'Hiring Stage', width: '10%', render: (value: string) => (
                <span className="text-sm font-medium text-gray-700">{value ? value : "-"}</span>
            )
        },
        {
            key: 'latestFeedback', header: 'Latest Feedback', width: '10%', render: (value: string) => (
                <span className="text-sm font-medium text-gray-700">{value ? value : "-"}</span>
            )
        },
        {
            key: 'createInterview', header: 'Create Interview', width: '10%', render: (value: string) => (
                <span className="text-sm font-medium text-gray-700">{value ? value : "-"}</span>
            )
        },
        {
            key: 'createAssessment', header: 'Create Assessment', width: '10%', render: (value: string) => (
                <span className="text-sm font-medium text-gray-700">{value ? value : "-"}</span>
            )
        },
        {
            key: 'resume',
            header: 'Resume',
            width: '3%',
            render: (value: string) => (
                <a className="text-sm font-medium text-blue-600" target='_blank' href={value} onClick={(e) => e.stopPropagation()} // Prevent row click
                    rel="noopener noreferrer">{value ? "View" : "-"}</a>
            ),
        },
    ];
    const updateColums = columns.filter((col) => {
        const isChecked = (titleCol?.length > 0 ? titleCol : CandidatesDetailEdit)?.filter((item: any) => item.name === col.key)[0]?.isChecked
        return isChecked
    })

    const handleRowClick = (row: CandidateDetail) => {
        console.log("🚀 ~ handleRowClick ~ row:", row)
        const rowId = row?.id
        // router.push(`/candidates/${rowId}`);
        router.push(`${route}/${rowId}?jobTitle=${jobTitle}`);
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

export default CandidatesDetailTable;