// import React from 'react';

// interface BadgeProps {
//   value: number | string;
//   color?: string;
//   isMultiple?: boolean;
// }

// const Badge: React.FC<BadgeProps> = ({ 
//   value, 
//   color = 'bg-indigo-100 text-indigo-800',
//   isMultiple,
// }) => {
//   return (
//     <span className={`px-3 py-1.5 rounded-lg text-sm ${color}`}>
//       {value}
//     </span>
//   );
// };

// export default Badge;

import React from 'react';

interface BadgeProps {
  value: number | string;
  color?: string;
  status?: "Upcoming" | "Ongoing" | "On hold" | "Completed";
}

const Badge: React.FC<BadgeProps> = ({
  value,
  color,
  status,
}) => {
  const getStatusColor = () => {
    if (!status) return color;
    switch (status) {
      case 'Completed':
        return 'bg-green-100 text-green-800';
      case 'On hold':
        return 'bg-red-100 text-red-800';
      case 'Ongoing':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <span className={`px-3 py-1.5 rounded-lg text-sm ${getStatusColor()}`}>
      {value}
    </span>
  );
};

export default Badge;
