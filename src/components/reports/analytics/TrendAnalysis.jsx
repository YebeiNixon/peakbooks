import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const processDataForTrend = (transactions, accounts) => {
    if (!transactions || !accounts) return [];

    const accountsMap = accounts.reduce((acc, account) => {
        acc[account.id] = account;
        return acc;
    }, {});

    const monthlyData = {};

    transactions.forEach(transaction => {
        const date = new Date(transaction.transaction_date);
        const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        
        if (!monthlyData[month]) {
            monthlyData[month] = { revenue: 0, expenses: 0, profit: 0 };
        }

        const account = accountsMap[transaction.account_id];
        if (!account) return;

        const amount = (transaction.debit || 0) - (transaction.credit || 0);
        if (account.account_type === 'revenue') monthlyData[month].revenue -= amount;
        if (account.account_type === 'expense') monthlyData[month].expenses += amount;
    });

    const chartData = Object.keys(monthlyData).sort().map(month => {
        const data = monthlyData[month];
        data.profit = data.revenue - data.expenses;
        return { name: month, ...data };
    });

    return chartData;
};

const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="neu-card p-4 border-none bg-neu-base/80 backdrop-blur-sm">
                <p className="font-bold text-neu-text-primary">{label}</p>
                {payload.map(p => (
                    <p key={p.name} style={{ color: p.color }}>
                        {`${p.name}: KES ${Math.round(p.value).toLocaleString()}`}
                    </p>
                ))}
            </div>
        );
    }
    return null;
};

export default function TrendAnalysis({ transactions, accounts }) {
    const trendData = processDataForTrend(transactions, accounts);

    if (trendData.length === 0) {
        return <div className="text-neu-text-secondary h-[350px] flex items-center justify-center">Not enough data for trend analysis.</div>;
    }

    return (
        <div style={{ height: 350 }}>
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 30, left: 20, bottom: 0 }}>
                    <defs>
                        <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#4ade80" stopOpacity={0.8}/>
                            <stop offset="95%" stopColor="#4ade80" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorExpenses" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f87171" stopOpacity={0.8}/>
                            <stop offset="95%" stopColor="#f87171" stopOpacity={0}/>
                        </linearGradient>
                         <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#60a5fa" stopOpacity={0.8}/>
                            <stop offset="95%" stopColor="#60a5fa" stopOpacity={0}/>
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(128, 128, 128, 0.2)" />
                    <XAxis dataKey="name" tick={{ fill: '#A0A0A0' }} />
                    <YAxis tickFormatter={(value) => `KES ${Math.round(value/1000)}k`} tick={{ fill: '#A0A0A0' }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ color: '#A0A0A0' }} />
                    <Area type="monotone" dataKey="revenue" stroke="#4ade80" fillOpacity={1} fill="url(#colorRevenue)" />
                    <Area type="monotone" dataKey="expenses" stroke="#f87171" fillOpacity={1} fill="url(#colorExpenses)" />
                    <Area type="monotone" dataKey="profit" stroke="#60a5fa" fillOpacity={1} fill="url(#colorProfit)" />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
}