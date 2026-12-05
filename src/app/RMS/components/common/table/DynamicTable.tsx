import { TableProps } from '@/types/tableTypes';
import React from 'react';
import TableHeader from './TableHeader';
import TableSkeleton from './TableSkeleton';
import TableRow from './TableRow';

const DynamicTable: React.FC<TableProps> = ({
  columns,
  data,
  headerClassName = 'bg-indigo-500 text-white',
  // rowClassName = 'hover:bg-gray-200 border-b border-gray-200',
  cellClassName = 'px-4 py-4',
  onRowClick,
  uniqueIdField = 'id',
  isLoading = false,
}) => {
  return (
    <div data-ui="surface" className="rms-data-table">
      <table data-ui="table" className="w-full border-collapse">
        <TableHeader
          columns={columns}
          className={`${headerClassName} uppercase`}
        />

        <tbody>
          {isLoading ? (
            <TableSkeleton
              columns={columns?.length}
              rows={5}
              cellClassName={cellClassName}
            />
          ) : data?.length > 0 ? (
            data?.map((row, index) => (
              <TableRow
                key={uniqueIdField ? row[uniqueIdField] : index}
                row={row}
                columns={columns}
                cellClassName={cellClassName}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                uniqueIdField={uniqueIdField}
              />
            ))
          ) : (
            <tr>
              <td
                colSpan={columns?.length}
                className={`${cellClassName} text-center py-8 text-gray-500`}
              >
                No data available
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default DynamicTable;