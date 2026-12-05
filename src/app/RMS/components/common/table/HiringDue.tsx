interface HiringDueProps {
  days: string;
}

export const HiringDue = ({ days }: HiringDueProps) => {
  return <div className="text-green-600">{days}</div>;
};