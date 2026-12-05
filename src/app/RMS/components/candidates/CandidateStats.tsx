import React from "react";
import StatsCard from "../StatsCard";
import { usePathname, useRouter } from "next/navigation";
import { useGetCandidateCountByJobOpeningIdQuery } from "@/redux/services/jobOpeningsApi";
import Loader from "../Loader";

// Type for card data
interface StatsCardData {
    title: string;
    value: number;
    tColor?: string;
    color: string;
    bgColor: string;
}


const CandidateStats = ({ id, jobTitle }: { id: string, jobTitle: string }) => {
    const pathname = usePathname();
    const router = useRouter();


    const { data: countData, isLoading } = useGetCandidateCountByJobOpeningIdQuery(id);
    // Card data array
    const statsData: StatsCardData[] = [
        {
            title: "Total Applications",
            value: countData?.data?.noOfApp ?? 0,
            tColor: "text-white",
            color: "text-white",
            bgColor: "bg-blue-500",
        },
        {
            title: "Shortlisted",
            value: countData?.data?.Shortlisted ?? 0,
            color: "text-indigo-500",
            bgColor: "bg-white",
        },
        {
            title: "Interviewed",
            value: countData?.data?.Interviewed ?? 0,
            color: "text-purple-500",
            bgColor: "bg-white",
        },
        {
            title: "Selected",
            value: countData?.data?.Selected ?? 0,
            color: "text-green-600",
            bgColor: "bg-white",
        },
        {
            title: "Unassessed",
            value: countData?.data?.Unassessed ?? 0,
            color: "text-sky-600",
            bgColor: "bg-white",
        },
        {
            title: "Rejected",
            value: countData?.data?.Rejected ?? 0,
            color: "text-red-500",
            bgColor: "bg-white",
        },
    ];

    return (
        <div className="bg-[#f9f9fb] px-8 py-2.5">
            {/* <div className="mb-4 text-xl text-gray-500 capitalize">
                {pathname?.split("/")?.[1]} {">"}{" "}
                <span className="font-medium text-gray-700">{jobTitle}</span>
            </div> */}
            <div className="mb-4 text-xl text-gray-500 capitalize">
                <span
                    className="text-gray-500 cursor-pointer hover:underline"
                    onClick={() => router.push(`/${pathname?.split("/")?.[1] || ""}`)}
                >
                    {pathname?.split("/")?.[1]}
                </span>
                {" > "}
                <span className="font-medium text-gray-700">{jobTitle}</span>
            </div>
            <div className="flex flex-wrap gap-4 ">
                {statsData.map((stat, index) => (
                    <StatsCard key={index} {...stat} />
                ))}
            </div>
            <Loader isLoading={isLoading} />
        </div>
    );
};

export default CandidateStats;
