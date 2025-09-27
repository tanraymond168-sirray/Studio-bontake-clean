
"use server"

import { formatDistanceToNow } from "date-fns";

export type Announcement = {
    id: string;
    title: string;
    content: string;
    time: string;
    createdAt: Date;
    companyId: string;
};

export type Document = {
    id: string;
    name: string;
    lastModified: string;
    owner: string;
};

export type DocumentSectionType = {
    id: string;
    title: string;
    description: string;
    documents: Document[];
    defaultAction: 'Generate' | 'View';
    companyId: string;
};

let mockAnnouncements: Announcement[] = [];

let mockDocumentSections: DocumentSectionType[] = [
    {
        id: 'sec-1',
        companyId: 'C-001',
        title: "Contract & Offer Templates",
        description: "Standard templates for new employee recruitment and offer letters. Use the 'Generate' action to create a new document from these templates.",
        defaultAction: 'Generate',
        documents: [
            { id: 'D-001', name: 'Employment Agreement (Full-Time).docx', lastModified: '2024-07-15', owner: 'HR Team' },
            { id: 'D-002', name: 'Independent Contractor Agreement.docx', lastModified: '2024-06-20', owner: 'Legal' },
            { id: 'D-003', name: 'Internship Offer Letter.docx', lastModified: '2024-05-10', owner: 'HR Team' },
        ]
    },
    {
        id: 'sec-2',
        companyId: 'C-001',
        title: "Onboarding Documents",
        description: "Documents for new hires to review and complete during their first week.",
        defaultAction: 'View',
        documents: [
            { id: 'D-004', name: 'New Hire Onboarding Course.pdf', lastModified: '2024-07-01', owner: 'HR Team' },
            { id: 'D-005', name: 'IT Setup & Security Policy.pdf', lastModified: '2024-07-02', owner: 'IT Dept' },
        ]
    },
    {
        id: 'sec-3',
        companyId: 'C-001',
        title: "Policy Guides",
        description: "Company-wide policies that every team member should be familiar with.",
        defaultAction: 'View',
        documents: [
             { id: 'D-006', name: 'Employee Handbook v3.pdf', lastModified: '2024-01-01', owner: 'HR Team' },
             { id: 'D-007', name: 'Remote Work Policy.pdf', lastModified: '2023-11-15', owner: 'HR Team' },
        ]
    }
];

export async function getAnnouncements(companyId?: string): Promise<Announcement[]> {
    const filtered = companyId ? mockAnnouncements.filter(a => a.companyId === companyId) : mockAnnouncements;
    return [...filtered].sort((a,b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function addAnnouncement(announcementData: Omit<Announcement, 'id' | 'time' | 'createdAt'>): Promise<Announcement> {
    const newAnnouncement = {
        ...announcementData,
        id: `ANNC-${Date.now()}`,
        createdAt: new Date(),
        time: formatDistanceToNow(new Date(), { addSuffix: true }),
    };
    mockAnnouncements.unshift(newAnnouncement);
    return newAnnouncement;
}


export async function getDocumentSections(companyId?: string): Promise<DocumentSectionType[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    if (companyId) {
        return JSON.parse(JSON.stringify(mockDocumentSections.filter(s => s.companyId === companyId)));
    }
    return JSON.parse(JSON.stringify(mockDocumentSections));
}

export async function addDocumentSection(sectionData: Omit<DocumentSectionType, 'id' | 'documents'>): Promise<DocumentSectionType> {
    await new Promise(resolve => setTimeout(resolve, 200));
    const newSection: DocumentSectionType = {
        ...sectionData,
        id: `sec-${Date.now()}`,
        documents: [],
    };
    mockDocumentSections.push(newSection);
    return newSection;
}

export async function updateDocumentSection(sectionData: DocumentSectionType): Promise<DocumentSectionType> {
    await new Promise(resolve => setTimeout(resolve, 200));
    const index = mockDocumentSections.findIndex(s => s.id === sectionData.id);
    if (index === -1) throw new Error("Section not found");
    mockDocumentSections[index] = sectionData;
    return sectionData;
}

export async function deleteDocumentSection(sectionId: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 200));
    mockDocumentSections = mockDocumentSections.filter(s => s.id !== sectionId);
}

export async function addDocumentToSection(sectionId: string, documentName: string): Promise<Document> {
    await new Promise(resolve => setTimeout(resolve, 200));
    const sectionIndex = mockDocumentSections.findIndex(s => s.id === sectionId);
    if (sectionIndex === -1) throw new Error("Section not found");
    
    const newDocument: Document = {
        id: `D-${Date.now()}`,
        name: documentName,
        lastModified: format(new Date(), "yyyy-MM-dd"),
        owner: "Admin", // Or current user
    };
    
    mockDocumentSections[sectionIndex].documents.push(newDocument);
    return newDocument;
}

export async function deleteDocumentFromSection(sectionId: string, documentId: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 200));
    const sectionIndex = mockDocumentSections.findIndex(s => s.id === sectionId);
    if (sectionIndex === -1) throw new Error("Section not found");
    
    mockDocumentSections[sectionIndex].documents = mockDocumentSections[sectionIndex].documents.filter(d => d.id !== documentId);
}
