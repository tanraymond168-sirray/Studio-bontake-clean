
"use server";

export type OnboardingTask = {
    id: string;
    title: string;
    description: string;
    assigneeType: 'Employee' | 'Manager';
    isMandatory: boolean;
    isCompleted: boolean;
    stepType: 'form' | 'document' | 'task';
    stepLink: string;
};

export type OnboardingTemplate = {
    countryCode: 'SG' | 'US';
    tasks: OnboardingTask[];
};

// In a real app, this would be a database.
const mockTemplates: OnboardingTemplate[] = [
    {
        countryCode: 'SG',
        tasks: [
            { id: 't1-sg', title: 'Complete Personal Details Form', description: 'Fill out your personal and bank details for payroll.', assigneeType: 'Employee', isMandatory: true, isCompleted: false, stepType: 'form', stepLink: '/hr/employees/{id}?tab=profile' },
            { id: 't2-sg', title: 'Sign Employment Contract', description: 'Review and e-sign your employment agreement.', assigneeType: 'Employee', isMandatory: true, isCompleted: false, stepType: 'document', stepLink: '/hr/documents#contracts' },
            { id: 't3-sg', title: 'Review Employee Handbook', description: 'Read and acknowledge the company-wide policies.', assigneeType: 'Employee', isMandatory: true, isCompleted: false, stepType: 'document', stepLink: '/hr/policies' },
            { id: 't4-sg', title: 'Set up 30-60-90 Day Plan', description: 'Work with your manager to define your initial goals.', assigneeType: 'Manager', isMandatory: true, isCompleted: false, stepType: 'task', stepLink: '/hr/employees/{id}?tab=30-60-90' },
        ],
    },
    {
        countryCode: 'US',
        tasks: [
            { id: 't1-us', title: 'Complete Form W-4', description: 'Fill out your federal tax withholding form.', assigneeType: 'Employee', isMandatory: true, isCompleted: false, stepType: 'form', stepLink: '#' },
            { id: 't2-us', title: 'Complete Form I-9', description: 'Verify your identity and employment authorization.', assigneeType: 'Employee', isMandatory: true, isCompleted: false, stepType: 'form', stepLink: '#' },
            { id: 't3-us', title: 'Sign Employment Agreement', description: 'Review and e-sign your employment agreement.', assigneeType: 'Employee', isMandatory: true, isCompleted: false, stepType: 'document', stepLink: '/hr/documents#contracts' },
            { id: 't4-us', title: 'Set up 30-60-90 Day Plan', description: 'Work with your manager to define your initial goals.', assigneeType: 'Manager', isMandatory: true, isCompleted: false, stepType: 'task', stepLink: '/hr/employees/{id}?tab=30-60-90' },
        ],
    },
];

let employeeTaskStatus: Record<string, Record<string, boolean>> = {};


export async function getOnboardingChecklistForEmployee(employeeId: string, countryCode: 'SG' | 'US'): Promise<OnboardingTask[]> {
    await new Promise(resolve => setTimeout(resolve, 200));
    const template = mockTemplates.find(t => t.countryCode === countryCode);
    if (!template) {
        return [];
    }
    const employeeStatuses = employeeTaskStatus[employeeId] || {};
    return template.tasks.map(task => ({
        ...task,
        isCompleted: !!employeeStatuses[task.id],
    }));
}

export async function startOnboarding(employeeId: string, countryCode: 'SG' | 'US'): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 100));
    // This function would initialize the state for a new employee.
    // For our mock, we just ensure an entry exists.
    if (!employeeTaskStatus[employeeId]) {
        employeeTaskStatus[employeeId] = {};
    }
    console.log(`Onboarding started for employee ${employeeId} with ${countryCode} template.`);
}

export async function completeOnboardingTask(taskId: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 100));
    // This is a simplified mock. A real implementation would need the employeeId.
    for (const employeeId in employeeTaskStatus) {
        employeeTaskStatus[employeeId][taskId] = true;
    }
}
