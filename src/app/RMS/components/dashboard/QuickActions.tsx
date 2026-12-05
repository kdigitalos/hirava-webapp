'use client';

import React from 'react';
import { Plus, Calendar, Users, LineChart } from 'lucide-react';
import { useRouter } from 'next/navigation';

const actions = [
    {
        title: 'New Job Opening',
        icon: <Plus className="w-5 h-5" />,
        bg: 'bg-blue-50',
        iconBg: 'bg-blue-100',
        routes: "/job-openings/new"
    },
    {
        title: 'Schedule Interview',
        icon: <Calendar className="w-5 h-5" />,
        bg: 'bg-green-50',
        iconBg: 'bg-blue-100',
        routes: "/interviews/create"
    },
    {
        title: 'New Candidate',
        icon: <Users className="w-5 h-5" />,
        bg: 'bg-orange-50',
        iconBg: 'bg-orange-100',
        routes: "/candidates/create"
    },
    {
        title: 'View Reports',
        icon: <LineChart className="w-5 h-5" />,
        bg: 'bg-purple-50',
        iconBg: 'bg-purple-100',
        routes: "/"
    },
];

const QuickActions: React.FC = () => {
    const route = useRouter()
    return (
        <div data-ui="surface" className="w-full p-6 bg-white shadow-sm rounded-xl">
            <h2 data-ui="section-title" className="mb-4 text-lg font-semibold">Quick Action</h2>
            <div className="grid grid-cols-2 gap-4">
                {actions?.map((action) => (
                    <div
                        key={action.title}
                        className={`flex flex-col items-center justify-center rounded-lg h-[170px] ${action.bg} p-4 hover:shadow-md cursor-pointer transition`}
                    >
                        <div onClick={() => route.push(action?.routes)}
                            className={`p-4 rounded-md ${action.iconBg} mb-2`}
                        >
                            {action.icon}
                        </div>
                        <p className="text-sm font-medium text-center text-gray-800">
                            {action.title}
                        </p>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default QuickActions;
