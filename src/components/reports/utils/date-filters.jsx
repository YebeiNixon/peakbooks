import { startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfQuarter, endOfQuarter, startOfYear, endOfYear, subWeeks, subMonths, subQuarters, subYears, isWithinInterval, parseISO } from 'date-fns';

export const getPeriodDates = (period) => {
    const now = new Date();
    let startDate, endDate;
    
    switch (period) {
        case 'this_week':
            startDate = startOfWeek(now);
            endDate = endOfWeek(now);
            break;
        case 'this_month':
            startDate = startOfMonth(now);
            endDate = endOfMonth(now);
            break;
        case 'last_month':
            startDate = startOfMonth(subMonths(now, 1));
            endDate = endOfMonth(subMonths(now, 1));
            break;
        case 'this_quarter':
            startDate = startOfQuarter(now);
            endDate = endOfQuarter(now);
            break;
        case 'last_quarter':
            startDate = startOfQuarter(subQuarters(now, 1));
            endDate = endOfQuarter(subQuarters(now, 1));
            break;
        case 'this_year':
            startDate = startOfYear(now);
            endDate = endOfYear(now);
            break;
        case 'last_year':
            startDate = startOfYear(subYears(now, 1));
            endDate = endOfYear(subYears(now, 1));
            break;
        default: // all_time
            startDate = new Date(2020, 0, 1);
            endDate = now;
            break;
    }
    
    return { startDate, endDate };
};

export const filterDataByPeriod = (data, period, dateField) => {
    if (!data || !Array.isArray(data)) {
        return [];
    }
    
    const { startDate, endDate } = getPeriodDates(period);
    
    return data.filter(item => {
        if (!item[dateField]) return false;
        
        try {
            const itemDate = typeof item[dateField] === 'string' 
                ? parseISO(item[dateField]) 
                : new Date(item[dateField]);
            
            return isWithinInterval(itemDate, { start: startDate, end: endDate });
        } catch (error) {
            console.warn('Error parsing date:', item[dateField], error);
            return false;
        }
    });
};

export const formatPeriodLabel = (period) => {
    switch (period) {
        case 'this_week': return 'This Week';
        case 'this_month': return 'This Month';
        case 'last_month': return 'Last Month';
        case 'this_quarter': return 'This Quarter';
        case 'last_quarter': return 'Last Quarter';
        case 'this_year': return 'This Year';
        case 'last_year': return 'Last Year';
        case 'all_time': return 'All Time';
        default: return 'Custom Period';
    }
};