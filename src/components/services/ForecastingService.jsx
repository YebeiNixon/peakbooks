import {
    startOfTomorrow,
    addMonths,
    format,
    startOfMonth,
    endOfMonth,
    eachMonthOfInterval,
    subMonths
} from 'date-fns';

class ForecastingService {
    generateCashFlowForecast(invoices = [], expenses = [], forecastPeriod = 6) {
        if (!invoices.length || !expenses.length) {
            return { forecast: [], generatedInsights: [] };
        }

        const historicalMonths = 6;
        const today = new Date();
        const historicalStartDate = startOfMonth(subMonths(today, historicalMonths - 1));
        const forecastEndDate = endOfMonth(addMonths(today, forecastPeriod -1));

        const monthlyTotals = {};

        const months = eachMonthOfInterval({
            start: historicalStartDate,
            end: forecastEndDate
        });
        
        months.forEach(month => {
            const monthKey = format(month, 'yyyy-MM');
            monthlyTotals[monthKey] = {
                month: format(month, 'MMM yyyy'),
                income: 0,
                expenses: 0,
                netFlow: 0
            };
        });
        
        invoices.forEach(inv => {
            const monthKey = format(new Date(inv.invoice_date), 'yyyy-MM');
            if (monthlyTotals[monthKey]) {
                monthlyTotals[monthKey].income += inv.total_amount || 0;
            }
        });

        expenses.forEach(exp => {
            const monthKey = format(new Date(exp.expense_date), 'yyyy-MM');
            if (monthlyTotals[monthKey]) {
                monthlyTotals[monthKey].expenses += exp.amount || 0;
            }
        });

        let historicalIncome = 0;
        let historicalExpenses = 0;
        let historicalNetFlow = 0;
        let monthsWithData = 0;

        for (let i = 1; i <= historicalMonths; i++) {
            const monthKey = format(subMonths(today, i), 'yyyy-MM');
            if (monthlyTotals[monthKey]) {
                historicalIncome += monthlyTotals[monthKey].income;
                historicalExpenses += monthlyTotals[monthKey].expenses;
                monthsWithData++;
            }
        }
        
        const avgMonthlyIncome = monthsWithData > 0 ? historicalIncome / monthsWithData : 0;
        const avgMonthlyExpenses = monthsWithData > 0 ? historicalExpenses / monthsWithData : 0;

        // Populate forecast
        for (let i = 0; i < forecastPeriod; i++) {
            const month = addMonths(today, i);
            const monthKey = format(month, 'yyyy-MM');
            if (monthlyTotals[monthKey]) {
                monthlyTotals[monthKey].income = avgMonthlyIncome;
                monthlyTotals[monthKey].expenses = avgMonthlyExpenses;
            }
        }

        const forecast = Object.values(monthlyTotals).map(data => ({
            ...data,
            netFlow: data.income - data.expenses
        }));

        const generatedInsights = this.generateInsights(forecast.slice(-forecastPeriod), avgMonthlyIncome, avgMonthlyExpenses);

        return { forecast, generatedInsights };
    }

    generateInsights(forecastData, avgIncome, avgExpenses) {
        const insights = [];

        const totalProjectedIncome = forecastData.reduce((sum, d) => sum + d.income, 0);
        const totalProjectedExpenses = forecastData.reduce((sum, d) => sum + d.expenses, 0);
        const totalProjectedNet = totalProjectedIncome - totalProjectedExpenses;

        if (totalProjectedNet > 0) {
            insights.push({
                type: 'positive',
                title: 'Positive Cash Flow Trend',
                message: `Your business is projected to have a net positive cash flow of KES ${totalProjectedNet.toLocaleString()} over the next ${forecastData.length} months.`
            });
        } else {
            insights.push({
                type: 'negative',
                title: 'Negative Cash Flow Warning',
                message: `Your business is projected to have a net negative cash flow of KES ${Math.abs(totalProjectedNet).toLocaleString()} over the next ${forecastData.length} months.`
            });
        }

        const firstNegativeMonth = forecastData.find(d => d.netFlow < 0);
        if (firstNegativeMonth) {
            insights.push({
                type: 'warning',
                title: `Potential Shortfall in ${firstNegativeMonth.month}`,
                message: `You may face a cash shortfall. Consider increasing sales or cutting costs before then.`
            });
        }

        if (avgIncome > avgExpenses * 1.5) {
             insights.push({
                type: 'info',
                title: 'Strong Profitability',
                message: 'Your income significantly outweighs your expenses. Consider reinvesting profits for growth.'
            });
        }
        
        return insights;
    }
}

export default new ForecastingService();