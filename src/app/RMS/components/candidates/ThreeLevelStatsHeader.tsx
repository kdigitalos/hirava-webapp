import React from "react";
import { useParams, usePathname, useRouter } from "next/navigation";

interface ThreeLevelStatsHeaderProps {
  first: string;
  second: string;
  third: string;
  firstPath: any
}

const ThreeLevelStatsHeader = ({ first, second, third, firstPath }: ThreeLevelStatsHeaderProps) => {
  const router = useRouter();
  const params = useParams();

  const id = params?.id;

  const handleFirstClick = () => {
    router.push(firstPath); // Direct candidates page par le jai
  };

  const handleSecondClick = () => {
    router.back(); // 1 step back jai
  };

  return (
    <div className="bg-[#f9f9fb] px-8 py-2.5">
      <div className="mb-4 text-lg text-gray-500 capitalize">
        <span
          className="hover:underline cursor-pointer text-gray-500"
          onClick={handleFirstClick}
        >
          {first}
        </span>
        {" > "}
        <span
          className="hover:underline cursor-pointer text-gray-500"
          onClick={handleSecondClick}
        >
          {second}
        </span>
        {" > "}
        <span className="font-medium text-gray-700">{third}</span>
      </div>
    </div>
  );
};

export default ThreeLevelStatsHeader;
