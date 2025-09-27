

"use server"

export type TaxFormTemplate = {
    id: string;
    name: string;
    fileName?: string;
    content?: string;
};

const initialTemplates: TaxFormTemplate[] = [
    { id: 'TFT-001', name: 'IR8A (Singapore)' },
    { id: 'TFT-002', name: 'Form W-2 (US)' },
    { id: 'TFT-003', name: 'P60 (UK)' },
];

let mockTaxFormTemplates: TaxFormTemplate[] = [...initialTemplates];


export async function getTaxFormTemplates(): Promise<TaxFormTemplate[]> {
    await new Promise(resolve => setTimeout(resolve, 200));
    return JSON.parse(JSON.stringify(mockTaxFormTemplates));
}

export async function addTaxFormTemplate(newTemplateData: Omit<TaxFormTemplate, 'id'>): Promise<TaxFormTemplate> {
    await new Promise(resolve => setTimeout(resolve, 300));
    const newTemplate = { ...newTemplateData, id: `TFT-${Date.now()}` };
    mockTaxFormTemplates.push(newTemplate);
    return newTemplate;
}

export async function deleteTaxFormTemplate(templateId: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 300));
    mockTaxFormTemplates = mockTaxFormTemplates.filter(t => t.id !== templateId);
}
