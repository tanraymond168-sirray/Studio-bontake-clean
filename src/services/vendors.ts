

"use server"

export type Vendor = {
  id: string;
  name: string;
  contactName: string;
  contactEmail: string;
  tin: string;
  defaultCurrency: string;
  paymentDetails?: string;
  companyId: string;
};

const mockVendorsList: Vendor[] = [
  { id: 'V-001', name: 'AWS', contactName: 'John Smith', contactEmail: 'billing@aws.com', tin: 'XX-XXX4567', defaultCurrency: 'USD', paymentDetails: 'Bank: DBS, Account: 123-456-789', companyId: 'C-001' },
  { id: 'V-002', name: 'Staples', contactName: 'Jane Doe', contactEmail: 'accounts@staples.com', tin: 'XX-XXX5678', defaultCurrency: 'USD', paymentDetails: '', companyId: 'C-001' },
  { id: 'V-003', name: 'Acme Corp', contactName: 'Robert Johnson', contactEmail: 'finance@acme.com', tin: 'XX-XXX6789', defaultCurrency: 'EUR', paymentDetails: 'IBAN: DE89 3704 0044 0532 0130 00, BIC: COBADEFFXXX', companyId: 'C-001' },
  { id: 'V-004', name: 'Gusto', contactName: 'Emily White', contactEmail: 'payroll@gusto.com', tin: 'XX-XXX7890', defaultCurrency: 'USD', paymentDetails: 'Bank: Chase, Account: 456-789-012', companyId: 'C-001' },
];

export async function getVendors(companyId?: string): Promise<Vendor[]> {
    await new Promise(resolve => setTimeout(resolve, 200));
    if(companyId) {
        return JSON.parse(JSON.stringify(mockVendorsList.filter(v => v.companyId === companyId)));
    }
    return JSON.parse(JSON.stringify(mockVendorsList));
}

export async function addVendor(vendor: Omit<Vendor, 'id'>): Promise<Vendor> {
    await new Promise(resolve => setTimeout(resolve, 200));
    const newVendor: Vendor = {
        ...vendor,
        id: `V-${String(mockVendorsList.length + 5).padStart(3, '0')}`,
    };
    mockVendorsList.push(newVendor);
    return newVendor;
}
