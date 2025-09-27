
"use server"

export type Customer = {
  id: string;
  name: string;
  contactName: string;
  contactEmail: string;
  address?: string;
  contactNumber?: string;
  outstandingBalance: number;
  defaultCurrency: string;
  companyId: string;
  invoiceIds?: string[];
};

const mockCustomers: Customer[] = [
  { id: 'C-001', name: 'Innovate Corp', contactName: 'Alice Wonderland', contactEmail: 'alice@innovate.com', address: '123 Innovation Drive, San Francisco, CA', contactNumber: '+1 415-555-0101', outstandingBalance: 2500.00, defaultCurrency: 'USD', companyId: 'C-001', invoiceIds: ['INV-001'] },
  { id: 'C-002', name: 'Tech Solutions Ltd.', contactName: 'Bob Builder', contactEmail: 'bob@techsolutions.com', address: '456 Tech Park, New York, NY', contactNumber: '+1 212-555-0102', outstandingBalance: 5000.00, defaultCurrency: 'USD', companyId: 'C-001', invoiceIds: ['INV-002'] },
  { id: 'C-003', name: 'Global Connect', contactName: 'Charlie Chaplin', contactEmail: 'charlie@globalconnect.com', address: '789 Globe Ave, London, UK', contactNumber: '+44 20 7946 0958', outstandingBalance: 15000.50, defaultCurrency: 'GBP', companyId: 'C-001', invoiceIds: ['INV-003'] },
  { id: 'C-004', name: 'Data Systems', contactName: 'Diana Prince', contactEmail: 'diana@datasystems.com', address: '101 Data Point, Chicago, IL', contactNumber: '+1 312-555-0104', outstandingBalance: 800.00, defaultCurrency: 'USD', companyId: 'C-001' },
];

export async function getCustomers(companyId?: string): Promise<Customer[]> {
    await new Promise(resolve => setTimeout(resolve, 200));
    if (companyId) {
        return JSON.parse(JSON.stringify(mockCustomers.filter(c => c.companyId === companyId)));
    }
    return JSON.parse(JSON.stringify(mockCustomers));
}

export async function addCustomer(customer: Omit<Customer, 'id'>): Promise<Customer> {
    await new Promise(resolve => setTimeout(resolve, 200));
    const newCustomer: Customer = {
        ...customer,
        id: `C-${String(mockCustomers.length + 5).padStart(3, '0')}`,
    };
    mockCustomers.push(newCustomer);
    return newCustomer;
}
