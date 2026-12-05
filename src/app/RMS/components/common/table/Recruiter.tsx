import React from 'react';

interface RecruiterProps {
  name: string;
  avatar?: string;
}

const Recruiter: React.FC<RecruiterProps> = ({ name, avatar }) => {
  return (
    <div className="flex items-center">
      {avatar && (
        <div className="w-8 h-8 mr-2 overflow-hidden rounded-full">
          <img
            src={avatar}
            alt={name}
            className="object-cover w-full h-full"
            onError={e => {
              (e.target as HTMLImageElement).src = "https://via.placeholder.com/50";
            }}
          />
        </div>
      )}
      <span className="text-sm">{name ? name : "-"}</span>
    </div>
  );
};

export default Recruiter;