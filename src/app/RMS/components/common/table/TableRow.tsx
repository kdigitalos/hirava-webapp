import { TableRowProps } from '@/types/tableTypes';
import React from 'react';

const TableRow: React.FC<TableRowProps> = ({
  row,
  columns,
  cellClassName = '',
  onClick,
  uniqueIdField = 'id'
}) => {
  return (
    <tr 
      className={`${onClick ? 'cursor-pointer hover:bg-gray-100' : ''} transition-colors duration-150 ease-in-out border-b border-gray-200 last:border-transparent`}
      onClick={onClick}
      data-id={uniqueIdField ? row[uniqueIdField] : undefined}
    >
      {columns.map((column, index) => (
        <td key={index} className={`${cellClassName} text-[#000000]`}>
          {column?.render ? column?.render(row[column?.key], row) : row[column?.key]}
        </td>
      ))}
    </tr>
  );
};

export default TableRow;