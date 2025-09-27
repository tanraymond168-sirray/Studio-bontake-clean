

type BankExportTemplate = {
    id: string;
    name: string;
    description: string;
    type: 'csv' | 'xml';
    mapping: Record<string, string>; // { sourceField: destinationHeader }
};

export const bankExportTemplates: BankExportTemplate[] = [
    {
        id: 'tpl-generic-csv',
        name: 'Generic CSV',
        description: 'A simple CSV format for bank payments.',
        type: 'csv',
        mapping: {
            'beneficiaryName': 'Beneficiary Name',
            'accountNumber': 'Account Number',
            'bankCode': 'Bank Code',
            'amount': 'Amount',
            'currency': 'Currency',
            'reference': 'Payment Reference',
        },
    },
    // {
    //     id: 'tpl-sepa-pain001',
    //     name: 'SEPA pain.001.001.03',
    //     description: 'Standard XML format for SEPA credit transfers.',
    //     type: 'xml',
    //     mapping: {
    //         // XML path mappings would go here
    //     },
    // },
    // {
    //     id: 'tpl-ach-nacha',
    //     name: 'ACH (NACHA)',
    //     description: 'Standard format for US domestic ACH payments.',
    //     type: 'csv', // Or fixed-width text file
    //     mapping: {
    //         // ACH field mappings would go here
    //     },
    // },
];
