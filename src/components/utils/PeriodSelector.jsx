import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar, Clock } from 'lucide-react';

export default function PeriodSelector({ selectedPeriod, onPeriodChange, className = "" }) {
    const periods = [
        { value: 'this_week', label: 'This Week' },
        { value: 'this_month', label: 'This Month' },
        { value: 'last_month', label: 'Last Month' },
        { value: 'this_quarter', label: 'This Quarter' },
        { value: 'last_quarter', label: 'Last Quarter' },
        { value: 'this_year', label: 'This Year' },
        { value: 'last_year', label: 'Last Year' },
        { value: 'all_time', label: 'All Time' }
    ];

    return (
        <div className={`flex items-center gap-2 ${className}`}>
            <Clock className="w-4 h-4 text-neu-text-secondary" />
            <Select value={selectedPeriod} onValueChange={onPeriodChange}>
                <SelectTrigger className="w-40 neu-button border-none">
                    <SelectValue placeholder="Select period" />
                </SelectTrigger>
                <SelectContent className="neu-card border-none">
                    {periods.map(period => (
                        <SelectItem key={period.value} value={period.value}>
                            {period.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}