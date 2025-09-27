
"use server";

export type Goal = {
    id: string;
    title: string;
    keyResults: { id: string; description: string; progress: number }[];
    status: 'On Track' | 'At Risk' | 'Off Track';
};

export type Review = {
    id: string;
    cycleId: string;
    reviewerName: string;
    feedback: string;
    submittedAt: string;
};

export type PerformanceData = {
    employeeId: string;
    currentCycle: string;
    goals: Goal[];
    reviews: Review[];
};

export type TeamMemberPerformance = {
    employeeId: string;
    employeeName: string;
    avatar: string;
    goalsProgress: number; // Overall progress percentage
    reviewStatus: 'Not Started' | 'In Progress' | 'Completed';
}

const mockPerformanceData: Record<string, PerformanceData> = {
    "U-001": {
        employeeId: "U-001",
        currentCycle: "Q3 2024",
        goals: [
            { id: 'G-1', title: "Launch Project Phoenix", keyResults: [{id: 'KR-1', description: 'Achieve 1000 beta signups', progress: 75}], status: 'On Track' },
            { id: 'G-2', title: "Improve API Latency", keyResults: [{id: 'KR-2', description: 'Reduce p95 latency to < 200ms', progress: 90}], status: 'On Track' },
        ],
        reviews: [
            { id: 'R-1', cycleId: 'Q2 2024', reviewerName: 'Diana Prince', feedback: 'Alice consistently delivers high-quality work and is a great mentor to her team.', submittedAt: '2024-07-01' }
        ]
    }
};

const mockTeamPerformanceData: TeamMemberPerformance[] = [
    { employeeId: 'U-002', employeeName: 'Bob Builder', avatar: 'https://i.pravatar.cc/150?u=bob', goalsProgress: 80, reviewStatus: 'Completed' },
    { employeeId: 'U-003', employeeName: 'Charlie Chaplin', avatar: 'https://i.pravatar.cc/150?u=charlie', goalsProgress: 65, reviewStatus: 'In Progress' },
];

export async function getPerformanceDataForUser(employeeId: string): Promise<PerformanceData | null> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockPerformanceData[employeeId] || null;
}

export async function getTeamPerformanceData(managerId: string): Promise<TeamMemberPerformance[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    // In a real app, this would filter by users reporting to managerId
    return mockTeamPerformanceData;
}
