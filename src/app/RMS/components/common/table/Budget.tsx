import React from 'react';

interface BudgetProps {
  value: number;
}

const Budget: React.FC<BudgetProps> = ({ value }) => {
  const formattedValue = !isNaN(Number(value))
    ? new Intl.NumberFormat('en-IN').format(value)
    : value;

  return (
    <>
      {
        formattedValue ? <span className="px-3 py-1.5 rounded-lg text-sm text-[#000000]">
          {formattedValue}
        </span > : <div className="flex items-center gap-2">
          <span className="text-2xl text-gray-500">-</span>
        </div>}
    </>
  );
};

export default Budget;
