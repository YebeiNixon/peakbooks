import React, { useState, useEffect } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { exchangeRates } from '@/api/functions';

const currencies = [
    { code: 'KES', name: 'Kenyan Shilling' },
    { code: 'USD', name: 'US Dollar' },
    { code: 'EUR', name: 'Euro' },
    { code: 'GBP', name: 'British Pound' },
    { code: 'ZAR', name: 'South African Rand' },
    { code: 'UGX', name: 'Ugandan Shilling' },
    { code: 'TZS', name: 'Tanzanian Shilling' }
];

export default function CurrencySelector({ value, onChange }) {
    const [isLoading, setIsLoading] = useState(false);

    const handleCurrencyChange = async (currencyCode) => {
        // Prevent event bubbling that could close the dialog
        event?.preventDefault();
        event?.stopPropagation();
        
        setIsLoading(true);
        try {
            let exchangeRate = 1;
            if (currencyCode !== 'KES') {
                const response = await exchangeRates({ 
                    action: 'getCurrentRate', 
                    baseCurrency: 'KES', 
                    targetCurrency: currencyCode 
                });
                if (response.data && response.data.success && response.data.rate) {
                    exchangeRate = response.data.rate;
                } else {
                     console.error('Failed to fetch rate:', response.data?.error);
                }
            }
            onChange(currencyCode, exchangeRate);
        } catch (error) {
            console.error('Error fetching exchange rate:', error);
            onChange(currencyCode, 1); // Fallback to 1:1 rate
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Select 
            value={value} 
            onValueChange={handleCurrencyChange}
            disabled={isLoading}
        >
            <SelectTrigger 
                onClick={(e) => e.stopPropagation()} // Prevent dialog closure
                className="neu-button border-0"
            >
                <SelectValue placeholder={isLoading ? "Loading..." : "Select Currency"} />
            </SelectTrigger>
            <SelectContent 
                className="neu-card border-none"
                onClick={(e) => e.stopPropagation()} // Prevent dialog closure
            >
                {currencies.map((currency) => (
                    <SelectItem 
                        key={currency.code} 
                        value={currency.code}
                        onClick={(e) => e.stopPropagation()} // Prevent dialog closure
                    >
                        {currency.code} - {currency.name}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}