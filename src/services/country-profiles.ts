
"use server";

export type CountryProfile = {
    countryCode: 'SG' | 'US' | 'UK';
    workWeek: ('Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun')[];
    holidaysSource: string; // URL or identifier for holiday data
    leaveMinimums: {
        annual: number;
        sick: number;
    };
    payrollCycle: 'monthly' | 'bi-weekly';
    currency: 'SGD' | 'USD' | 'GBP';
    dateFormat: 'dd/MM/yyyy' | 'MM/dd/yyyy';
    numberFormat: {
        decimal: '.' | ',';
        thousands: ',' | '.';
    };
};

const mockCountryProfiles: Record<'SG' | 'US' | 'UK', CountryProfile> = {
    'SG': {
        countryCode: 'SG',
        workWeek: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
        holidaysSource: 'https://www.mom.gov.sg/employment-practices/public-holidays',
        leaveMinimums: { annual: 14, sick: 14 },
        payrollCycle: 'monthly',
        currency: 'SGD',
        dateFormat: 'dd/MM/yyyy',
        numberFormat: { decimal: '.', thousands: ',' },
    },
    'US': {
        countryCode: 'US',
        workWeek: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
        holidaysSource: 'https://www.opm.gov/policy-data-oversight/pay-leave/federal-holidays/',
        leaveMinimums: { annual: 10, sick: 5 }, // Varies by state, this is a general example
        payrollCycle: 'bi-weekly',
        currency: 'USD',
        dateFormat: 'MM/dd/yyyy',
        numberFormat: { decimal: '.', thousands: ',' },
    },
    'UK': {
        countryCode: 'UK',
        workWeek: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
        holidaysSource: 'https://www.gov.uk/bank-holidays',
        leaveMinimums: { annual: 28, sick: 0 }, // SSP applies, but no minimum paid sick days
        payrollCycle: 'monthly',
        currency: 'GBP',
        dateFormat: 'dd/MM/yyyy',
        numberFormat: { decimal: '.', thousands: ',' },
    },
};

export async function getCountryProfile(countryCode: 'SG' | 'US' | 'UK'): Promise<CountryProfile> {
    await new Promise(resolve => setTimeout(resolve, 100));
    return mockCountryProfiles[countryCode];
}
