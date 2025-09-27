

export const spendingTrendData = [
  { date: "Jan 23", Desktop: 10500, Mobile: 12300 },
  { date: "Feb 23", Desktop: 11200, Mobile: 13400 },
  { date: "Mar 23", Desktop: 12800, Mobile: 14500 },
  { date: "Apr 23", Desktop: 13500, Mobile: 15200 },
  { date: "May 23", Desktop: 14100, Mobile: 16800 },
  { date: "Jun 23", Desktop: 15300, Mobile: 17500 },
];

export const spendByCategoryData = [
    { name: 'Travel', value: 4567, fill: 'var(--color-travel)' },
    { name: 'Software', value: 3210, fill: 'var(--color-software)' },
    { name: 'Office Supplies', value: 1890, fill: 'var(--color-supplies)' },
    { name: 'Utilities', value: 2345, fill: 'var(--color-utilities)' },
    { name: 'Other', value: 987, fill: 'var(--color-other)' },
];

export const spendByStatusData = [
    { name: 'Approved', value: 18700, fill: 'var(--color-approved)' },
    { name: 'Pending', value: 5400, fill: 'var(--color-pending)' },
    { name: 'Rejected', value: 2100, fill: 'var(--color-rejected)' },
]

export const companyUpdates = {
    "Transaction Notices": [
        { id: 1, content: "Invoice #INV-2024-07-001 for Acme Corp has been paid." },
        { id: 2, content: "Reimbursement request from @alice for $250 has been approved." },
        { id: 3, content: "Corporate card transaction at 'Staples' for $120.50 needs reconciliation." },
    ],
    "Feature Updates": [
        { id: 1, content: "New: AI-powered report generation is now live in the 'Reports' section." },
        { id: 2, content: "Update: You can now 'Flip to Bill' directly from a Purchase Order." },
        { id: 3, content: "Improvement: The dashboard charts are now more interactive." },
    ],
    "Announcements": [
        { id: 1, content: "Q3 2024 financial review meeting is scheduled for October 15th." },
        { id: 2, content: "Please remember to submit all EOM reports by the 5th of next month." },
        { id: 3, content: "Welcome our new team member, Charlie, to the finance department!" },
    ],
}

export const liveActivityLog = [
    { time: "14:32:11", user: "@bob", action: "SUBMITTED", entity: "Bill #B-2024-012" },
    { time: "14:31:58", user: "system", action: "GENERATED", entity: "Report 'Q2 Spend'" },
    { time: "14:30:45", user: "@alice", action: "APPROVED", entity: "Reimbursement #R-2024-088" },
    { time: "14:29:01", user: "admin", action: "UPDATED", entity: "User Role 'Accountant'" },
    { time: "14:28:33", user: "@carol", action: "RECONCILED", entity: "Transaction #CC-98765" },
    { time: "14:27:10", user: "system", action: "FLAGGED", entity: "Late Payment for #INV-2024-06-045" },
];

// In a production environment, this data would be fetched from a backend CMS or CRM.
export const featureUpdates = [
    { id: 3, title: '⏸️ Paused: Xero Integration Sync', content: 'The Xero integration is temporarily paused for scheduled maintenance. We expect it to be back online by 6 PM.', time: '1 hour ago' },
    { id: 1, title: '🚀 New: AI Report Builder', content: 'You can now use natural language to generate complex financial reports. Just ask the AI in the Reports page!', time: '2 days ago' },
    { id: 2, title: '🔧 Update: Approval Workflow Customization', content: 'We\'ve added more options to the approval policy editor, allowing for role-based and multi-step approvals.', time: '5 days ago' },
];

export const supportTickets = [
    {
        id: "TKT-001",
        subject: "Problem with Xero Sync",
        status: "Resolved",
        lastUpdate: "3 hours ago",
        messages: [
            { from: "You", content: "Hi, I'm having an issue where new bills aren't syncing to Xero automatically.", time: "1 day ago" },
            { from: "Bontake Support", content: "Hi there! We had a temporary maintenance pause. This is resolved now. Can you please try again?", time: "3 hours ago" },
        ]
    },
    {
        id: "TKT-002",
        subject: "How to add a new custom field?",
        status: "Awaiting your reply",
        lastUpdate: "2 days ago",
        messages: [
            { from: "You", content: "I can't figure out how to add a new custom field to my reimbursement form.", time: "2 days ago" },
            { from: "Bontake Support", content: "No problem! You can find this under Settings > Form Templates. Let us know if you need more help!", time: "2 days ago" },
        ]
    }
];
