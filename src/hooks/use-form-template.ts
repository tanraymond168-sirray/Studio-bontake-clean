
"use client";

import { useState, useEffect } from 'react';

export type FormField = {
    id: string;
    label: string;
    type: 'text' | 'textarea' | 'number' | 'date' | 'select' | 'currency';
    placeholder?: string;
    required: boolean;
    isStandard: boolean;
    group: 'primary' | 'secondary';
    options?: { id: string; value: string }[];
};

const mockTemplates: Record<string, FormField[]> = {
    "Reimbursement": [
        // Primary Group
        { id: 'merchant', label: 'Merchant', type: 'text', placeholder: 'e.g., Uber', required: true, isStandard: true, group: 'primary' },
        { id: 'description', label: 'Description', type: 'textarea', placeholder: 'e.g., Ride to airport for client meeting', required: true, isStandard: true, group: 'primary' },
        { id: 'note', label: 'Note', type: 'textarea', placeholder: 'e.g., Met with John from Acme Corp', required: true, isStandard: true, group: 'primary' },
        
        // Secondary Group
        { id: 'transactionDate', label: 'Date', type: 'date', required: true, isStandard: true, group: 'secondary' },
        { id: 'category', label: 'Category', type: 'select', required: true, isStandard: true, group: 'secondary', options: [
            { id: 'cat-travel', value: 'Travel' },
            { id: 'cat-software', value: 'Software' },
            { id: 'cat-meals', value: 'Meals' },
            { id: 'cat-supplies', value: 'Supplies' },
            { id: 'cat-other', value: 'Other' },
        ]},
        { id: 'budget', label: 'Budget', type: 'select', required: false, isStandard: false, group: 'secondary', placeholder: 'Select a budget', options: [
            { id: 'bud-eng', value: 'Engineering' },
            { id: 'bud-mkt', value: 'Marketing' },
            { id: 'bud-sales', value: 'Sales' },
        ]},
        { id: 'tax', label: 'Tax', type: 'select', required: false, isStandard: true, group: 'secondary', options: [
             // This will be populated from a service in a real app
            { id: 'tax-gst', value: 'GST' },
            { id: 'tax-vat', value: 'VAT' },
            { id: 'tax-none', value: 'No Tax' },
        ]},
        { id: 'amount', label: 'Amount', type: 'currency', required: true, isStandard: true, group: 'secondary' },
        { id: 'projectCode', label: 'Project Code', type: 'text', placeholder: 'e.g., Q4-Launch', required: false, isStandard: false, group: 'secondary' },
    ],
    // Other templates like "Bill" or "Card" would go here
};


export function useFormTemplate(templateName: string) {
    const [fields, setFields] = useState<FormField[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchTemplate = async () => {
            setIsLoading(true);
            // In a real app, this would be an API call to a database.
            // For now, we simulate it with a timeout and mock data.
            await new Promise(resolve => setTimeout(resolve, 200));
            
            const templateFields = mockTemplates[templateName] || [];
            setFields(templateFields);
            setIsLoading(false);
        };

        fetchTemplate();
    }, [templateName]);

    return { fields, isLoading };
}
