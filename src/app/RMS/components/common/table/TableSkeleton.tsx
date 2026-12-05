import React from 'react';

interface TableSkeletonProps {
  columns: number;
  rows: number;
  cellClassName?: string;
}

const TableSkeleton: React.FC<TableSkeletonProps> = ({ 
  columns, 
  rows,
  cellClassName = ''
}) => {
  return (
    <>
      {Array.from({ length: rows })?.map((_, rowIndex) => (
        <tr key={rowIndex} className="border-b border-gray-200">
          {Array.from({ length: columns })?.map((_, colIndex) => (
            <td key={colIndex} className={cellClassName}>
              <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
            </td>
          ))}
        </tr>
      ))}
    </>
  );
};

export default TableSkeleton;