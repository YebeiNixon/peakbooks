import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { getPeriodDates } from '../utils/date-filters';

const calculateActuals = (transactions, accounts, period) => {
    const { startDate, endDate } = getPeriodDates(period);
    
    const periodTransactions = transactions.filter(t => {
        const txDate = new Date(t.transaction_date);
        return txDate >= startDate && txDate <= endDate;
    });

    let actualRevenue = 0;
    let actualExpenses = 0;

    const accountsMap = accounts.reduce((acc, account) => {
        acc[account.id] = account;
        return acc;
    }, {});

    for (const transaction of periodTransactions) {
        const account = accountsMap[transaction.account_id];
        if (!account) continue;

        const amount = (transaction.debit || 0) - (transaction.credit || 0);
        if (account.account_type === 'revenue') actualRevenue -= amount;
        if (account.account_type === 'expense') actualExpenses += amount;
    }

    return { actualRevenue, actualExpenses };
};

const getBudgets = (companyProfile, period) => {
    const budgets = companyProfile?.budgets || {};
    switch (period) {
        case 'this_month':
        case 'last_month':
            return {
                revenue: budgets.monthly?.revenue || 0,
                expenses: budgets.monthly?.expenses || 0,
            };
        case 'this_quarter':
        case 'last_quarter':
            return {
                revenue: budgets.quarterly?.revenue || 0,
                expenses: budgets.quarterly?.expenses || 0,
            };
        case 'this_year':
        case 'last_year':
            return {
                revenue: budgets.annual?.revenue || 0,
                expenses: budgets.annual?.expenses || 0,
            };
        default:
            return { revenue: 0, expenses: 0 };
    }
};

const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        const data = payload[0].payload;
        return (
            <div className="neu-card p-4 border-none bg-neu-base/80 backdrop-blur-sm">
                <p className="font-bold text-neu-text-primary">{label}</p>
                <p className="text-green-500">{`Actual: KES ${Math.round(data.actual).toLocaleString()}`}</p>
                <p className="text-blue-500">{`Budget: KES ${Math.round(data.budget).toLocaleString()}`}</p>
                <p className={`font-semibold ${data.variance >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {`Variance: KES ${Math.round(data.variance).toLocaleString()} (${data.percentage.toFixed(0)}%)`}
                </p>
            </div>
        );
    }
    return null;
};

export default function BudgetVsActual({ transactions, accounts, companyProfile, period }) {
    if (!transactions || !accounts) return <div className="text-neu-text-secondary">Loading budget data...</div>;
    
    const { actualRevenue, actualExpenses } = calculateActuals(transactions, accounts, period);
    const { revenue: budgetRevenue, expenses: budgetExpenses } = getBudgets(companyProfile, period);

    if (budgetRevenue === 0 && budgetExpenses === 0) {
        return (
            <div className="text-neu-text-secondary h-[350px] flex items-center justify-center flex-col">
                <p className="mb-2">No budget data found for this period.</p>
                <p className="text-sm">Set up budgets in Settings to see this analysis.</p>
            </div>
        );
    }

    const data = [
        {
            name: 'Revenue',
            actual: actualRevenue,
            budget: budgetRevenue,
            variance: actualRevenue - budgetRevenue,
            percentage: budgetRevenue > 0 ? ((actualRevenue - budgetRevenue) / budgetRevenue) * 100 : (actualRevenue > 0 ? 100 : 0)
        },
        {
            name: 'Expenses',
            actual: actualExpenses,
            budget: budgetExpenses,
            variance: budgetExpenses - actualExpenses,
            percentage: budgetExpenses > 0 ? ((budgetExpenses - actualExpenses) / budgetExpenses) * 100 : (actualExpenses > 0 ? -100 : 0)
        },
    ];

    return (
        <div style={{ height: 350 }}>
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(128, 128, 128, 0.2)" />
                    <XAxis dataKey="name" tick={{ fill: '#A0A0A0' }} />
                    <YAxis tickFormatter={(value) => `KES ${Math.round(value/1000)}k`} tick={{ fill: '#A0A0A0' }} />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255, 255, 255, 0.1)' }} />
                    <Legend wrapperStyle={{ color: '#A0A0A0' }} />
                    <Bar dataKey="actual" name="Actual" fill="#4ade80" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="budget" name="Budget" fill="#60a5fa" radius={[4, 4, 0, 0]} />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}