
"use server"

// In a real application, this would be a database. For this demo, we'll use an in-memory array.

export interface TaxRate {
    id: string;
    name: string;
    rate: string;
    type: string;
    isDefault: boolean;
    lastModifiedBy?: string;
    lastModifiedDate?: string;
}

const mockTaxRates: TaxRate[] = [
  { id: 'tax-001', name: 'GST', rate: '7%', type: 'Sales Tax', isDefault: true, lastModifiedBy: 'admin', lastModifiedDate: '2024-07-28' },
  { id: 'tax-002', name: 'VAT', rate: '20%', type: 'Value Added Tax', isDefault: false, lastModifiedBy: 'system', lastModifiedDate: '2024-07-20' },
  { id: 'tax-003', name: 'No Tax', rate: '0%', type: 'Exempt', isDefault: false, lastModifiedBy: 'alice', lastModifiedDate: '2024-07-22' },
];

export async function getTaxRates(): Promise<TaxRate[]> {
    return new Promise(resolve => setTimeout(() => resolve(JSON.parse(JSON.stringify(mockTaxRates))), 300));
}
