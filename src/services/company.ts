
"use server"

export type CompanyProfile = {
    name?: string;
    address?: string;
    contactName?: string;
    contactEmail?: string;
    logo?: string;
    brandColor?: string;
}

// In a real application, this would be a database. For this demo, we'll use an in-memory object.
// This data will reset on each server restart, but it will be initialized by the signup flow.
let mockCompanyProfile: CompanyProfile = {
    name: "Bontake Inc.",
    address: "36 Carpenter Street, #02-01\nSingapore 059915",
    contactName: "Sir Raymond",
    contactEmail: "sir.raymond@bontake.com",
    logo: "/bontake-logo.png",
    brandColor: "#4A90E2",
};

export async function getCompanyProfile(): Promise<CompanyProfile> {
    // Simulate a network delay
    await new Promise(resolve => setTimeout(resolve, 200));
    return JSON.parse(JSON.stringify(mockCompanyProfile));
}

export async function updateCompanyProfile(profileData: Partial<CompanyProfile>): Promise<CompanyProfile> {
    // Simulate a network delay
    await new Promise(resolve => setTimeout(resolve, 300));
    mockCompanyProfile = { ...mockCompanyProfile, ...profileData };
    return JSON.parse(JSON.stringify(mockCompanyProfile));
}
