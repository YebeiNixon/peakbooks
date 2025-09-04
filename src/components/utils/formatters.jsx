/**
 * Utility functions for formatting financial data
 */

export const formatCurrency = (amount, currency = 'KES') => {
    if (amount === null || amount === undefined) return '0.00';
    
    const currencySymbols = {
        'KES': 'KES',
        'USD': '$',
        'EUR': '€',
        'GBP': '£',
        'TZS': 'TZS',
        'UGX': 'UGX'
    };

    const symbol = currencySymbols[currency] || currency;
    const formattedAmount = Math.abs(amount).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    return `${symbol} ${formattedAmount}`;
};

export const formatPercentage = (value, decimals = 1) => {
    if (value === null || value === undefined) return '0.0%';
    return `${value.toFixed(decimals)}%`;
};

export const formatNumber = (value, decimals = 0) => {
    if (value === null || value === undefined) return '0';
    return value.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
    });
};