import React from "react";
import { usePathname, useRouter } from "next/navigation";
import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp } from "@/features/hv/primitives";
import { readRounds, roundTitle } from "@/components/interviews/interviewRounds";

// Breadcrumb, title and level counts for one job's interviews, in the prototype layout (new screens/interview-job.html).
const InterviewsStatus = ({ title, level, rounds }: {
    title: string, rounds?: unknown, level: {
        totalL1: string,
        totalL2: string,
        totalL3: string,
        totalL4: string,
        totalL5: string
    }
}) => {
    const pathname = usePathname();
    const router = useRouter();

    // One card per round configured on the job (the classic four stages when the job has none).
    const counts = level as Record<string, string | undefined> | undefined;
    const icons = ["phone", "target", "users", "check"];
    const statsData = readRounds(rounds).map((round, index) => ({
        title: `L${round.level} ${roundTitle(round)}`,
        value: counts?.[`totalL${round.level}`] ? parseInt(counts[`totalL${round.level}`] as string) : 0,
        icon: icons[index] || "users", tone: index === 0 ? "ic-blue" : "",
    }));

    return (
        <>
            <p style={{ fontSize: 12, color: "var(--muted)", textTransform: "capitalize" }}>
                <a className="more" href="/interviews" onClick={(e) => { e.preventDefault(); router.push("/interviews"); }}>{pathname?.split("/")?.[1]}</a> &gt; <b style={{ color: "var(--ink)" }}>{title}</b>
            </p>
            <div className="ph"><div><h1>{title}</h1></div></div>
            <div className="kpis">
                {statsData.map((stat) => (
                    <div key={stat.title} className="card kpi lift">
                        <div className="k-top"><span className={`k-ico ${stat.tone}`}><HvIcon name={stat.icon} /></span>{stat.title}</div>
                        <div className="k-val"><CountUp value={stat.value} /></div>
                    </div>
                ))}
            </div>
        </>
    );
};

export default InterviewsStatus;
