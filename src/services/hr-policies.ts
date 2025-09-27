
"use server";

export type Policy = {
    id: string;
    companyId: string;
    countryCode: 'SG' | 'US' | 'UK';
    category: 'Leave' | 'Compensation' | 'Code of Conduct' | 'General';
    title: string;
    content: string;
    effectiveFrom: string; // ISO 8601 date string
    version: string;
    status: 'draft' | 'published';
};

// In a real application, this would be a database.
const mockPolicies: Policy[] = [
    {
        id: 'POL-001',
        companyId: 'C-001',
        countryCode: 'SG',
        category: 'Leave',
        title: 'Annual Leave Policy (Singapore)',
        content: 'Full-time employees are entitled to 14 days of paid annual leave. After 5 years of service, this increases to 21 days. Leave requests must be submitted at least 2 weeks in advance.',
        effectiveFrom: '2023-01-01',
        version: '1.2',
        status: 'published',
    },
    {
        id: 'POL-002',
        companyId: 'C-001',
        countryCode: 'US',
        category: 'Leave',
        title: 'Paid Time Off (PTO) Policy (US)',
        content: 'Employees accrue Paid Time Off (PTO) at a rate of 1.25 days per month. Unused PTO can be rolled over up to a maximum of 20 days.',
        effectiveFrom: '2023-01-01',
        version: '1.1',
        status: 'published',
    },
    {
        id: 'POL-003',
        companyId: 'C-001',
        countryCode: 'SG',
        category: 'Leave',
        title: 'Maternity Leave Policy (Singapore)',
        content: 'Eligible female employees are entitled to 16 weeks of paid maternity leave, in accordance with the Ministry of Manpower (MOM) guidelines.',
        effectiveFrom: '2023-01-01',
        version: '1.0',
        status: 'published',
    },
     {
        id: 'POL-004',
        companyId: 'C-001',
        countryCode: 'UK',
        category: 'Leave',
        title: 'Statutory Sick Pay (SSP) (UK)',
        content: 'Employees are entitled to Statutory Sick Pay (SSP) for up to 28 weeks if they are too ill to work. A doctor\'s note is required after 7 days of absence.',
        effectiveFrom: '2023-01-01',
        version: '1.0',
        status: 'published',
    },
    {
        id: 'POL-005',
        companyId: 'C-001',
        countryCode: 'SG',
        category: 'Code of Conduct',
        title: 'Code of Conduct',
        content: 'All employees are expected to maintain the highest standards of professionalism, integrity, and ethical behavior in all business dealings. This includes avoiding conflicts of interest and protecting company assets.',
        effectiveFrom: '2023-01-01',
        version: '2.0',
        status: 'published',
    },
     {
        id: 'POL-006',
        companyId: 'C-001',
        countryCode: 'SG',
        category: 'Compensation',
        title: 'Bonus Payout Schedule (DRAFT)',
        content: 'The annual performance bonus will be calculated based on company and individual performance. Payout is scheduled for March 15th of the following year.',
        effectiveFrom: '2025-01-01',
        version: '0.9',
        status: 'draft',
    },
];

export async function getPolicies(companyId: string, countryCode?: string): Promise<Policy[]> {
    await new Promise(resolve => setTimeout(resolve, 200));
    let results = mockPolicies.filter(p => p.companyId === companyId);
    if (countryCode) {
        results = results.filter(p => p.countryCode === countryCode);
    }
    return JSON.parse(JSON.stringify(results));
}

export async function getPolicyById(id: string): Promise<Policy | undefined> {
    await new Promise(resolve => setTimeout(resolve, 100));
    return mockPolicies.find(p => p.id === id);
}

export async function searchPolicies(query: string, companyId: string): Promise<Policy[]> {
    await new Promise(resolve => setTimeout(resolve, 200));
    const lowercasedQuery = query.toLowerCase();
    return mockPolicies.filter(p => 
        p.companyId === companyId &&
        p.status === 'published' && // Only search published policies
        (p.title.toLowerCase().includes(lowercasedQuery) || p.content.toLowerCase().includes(lowercasedQuery))
    );
}
