import { Column } from '@/types/tableTypes';
import React from 'react';

interface TableHeaderProps {
  columns: Column[];
  className?: string;
  cellClassName?: string;
}

const TableHeader: React.FC<TableHeaderProps> = ({
  columns,
  className = 'sticky top-0 z-10',
  cellClassName = 'px-5 py-3'
}) => {
  return (
    <thead className={className}>
      <tr className=''>
        {columns?.map((column, index) => (
          <th
            key={index}
            className={`text-left ${cellClassName} font-normal first:rounded-l-[15px] last:rounded-r-[15px]`}
            style={{ width: column?.width }}
          >
            {column?.header}
          </th>
        ))}
      </tr>
    </thead>
  );
};

export default TableHeader;