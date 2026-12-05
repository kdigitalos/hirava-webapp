"use client"
import { useEffect, useState } from "react";

export const navigation = [
    // Use canonical RMS routes directly, without legacy redirect hops.
    { name: "Dashboard", href: "/RMS/dashboard", current: true },
    { name: "Job Openings", href: "/RMS/job-openings", current: false },
    { name: "Candidates", href: "/RMS/candidates", current: false },
    { name: "Interviews", href: "/RMS/interviews", current: false },
    { name: "Analytics", href: "/RMS/analytics", current: false },
    { name: "Operations", href: "/RMS/operations", current: false },
    // // { name: "Leads", href: "/leads", current: false },
    // { name: 'Leads', href: '/leads', current: false, children: [{ name: 'Create Lead' }] },
    // {
    //     name: "Opportunities",
    //     href: "/opportunities",
    //     current: false,
    //     children: [
    //         { name: "Create Opportunity" },
    //         { name: "Visited" },
    //         { name: "Demo Attended" },
    //     ],
    // },
    // { name: "Learners", href: "/learner", current: false },
    // { name: "Batches", href: "/batches", current: false },
    // { name: "Trainers", href: "/trainers", current: false },
    // // // { name: "Courses", href: "/courses", current: false },
    // // // { name: "Ask AI", href: "/ask_aI", current: true },
    // // // { name: "Activities", href: "#", current: false },
    // { name: "Tasks", href: "/tasks", current: false },
];

type Ref<T> = React.RefObject<T>;

type EventHandler = (event: MouseEvent | TouchEvent) => void;

export function useOnClickOutsideMultiple(
    refs: Ref<any>[],
    handler: EventHandler
): void {
    useEffect(() => {
        const listener = (event: MouseEvent | TouchEvent) => {
            // Check if the event target is not contained in any of the refs
            if (
                refs.every(
                    (ref) => !ref.current || !ref.current.contains(event.target as Node)
                )
            ) {
                handler(event);
            }
        };

        document.addEventListener("mousedown", listener);
        document.addEventListener("touchstart", listener);

        return () => {
            document.removeEventListener("mousedown", listener);
            document.removeEventListener("touchstart", listener);
        };
    }, [refs, handler]);
}


interface WindowDimensions {
    width: number;
    height: number;
}

const getWindowDimensions = (): WindowDimensions => {
    if (typeof window !== 'undefined') {
        const { innerWidth: width, innerHeight: height } = window;
        return {
            width,
            height
        };
    };
    return {
        width: 0,
        height: 0
    };
}


export const useWindowDimensions = (): WindowDimensions => {
    const [windowDimensions, setWindowDimensions] = useState<WindowDimensions>(getWindowDimensions());

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const handleResize = () => {
                setWindowDimensions(getWindowDimensions());
            };

            window.addEventListener('resize', handleResize);
            return () => window.removeEventListener('resize', handleResize);
        }
    }, []);

    return windowDimensions;
}

// Format location array
export const formatLocation = (locations: string[] | null) => {
    if (!locations || locations.length === 0) return "N/A"
    return locations?.join(" / ")
}

export const flattenCandidates = (candidates: any) =>
    candidates?.map((item: any) => {
        const fields = Array.isArray(item.object)
            ? Object.fromEntries(item.object.map((f: any) => [f.name, f.value]))
            : {};
        return {
            ...item,
            ...fields,
        };
    });


export const encodeBase64 = (text: string): string => {
    try {
        return btoa(unescape(encodeURIComponent(text)));
    } catch (err) {
        console.error("Encoding failed:", err);
        return "";
    }
};

export const decodeBase64 = (base64: string): string => {
    try {
        return decodeURIComponent(escape(atob(base64)));
    } catch (err) {
        console.error("Decoding failed:", err);
        return "";
    }
};

export const copyToClipboard = async (text: string): Promise<void> => {
    try {
        await navigator.clipboard.writeText(text);
        console.log("Copied to clipboard:", text);
    } catch (err) {
        console.error("Failed to copy:", err);
    }
};


export const jobOpeningDosList = [
    "Use a clear and specific job title.",
    "Write a detailed and accurate job description.",
    "Mention the job location and work mode (remote/hybrid/on-site).",
    "Define required qualifications and skills clearly.",
    "Set an appropriate application deadline.",
];

export const jobOpeningDontsList = [
    "Don’t use vague or internal code names in the job title.",
    "Don’t leave any mandatory fields blank.",
    "Don’t copy-paste old job descriptions without updates.",
    "Don’t include any discriminatory or biased language.",
    "Don’t use informal language, emojis, or slang.",
];

