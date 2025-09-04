import React from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { getPeriodDates } from '../utils/date-filters';

const processExpenses = (expenses, period) => {
    const { startDate, endDate } = getPeriodDates(period);
    
    const periodExpenses = expenses.filter(expense => {
        const expenseDate = new Date(expense.expense_date);
        return expenseDate >= startDate && expenseDate <= endDate;
    });
    
    const categoryTotals = periodExpenses.reduce((acc, expense) => {
        const category = expense.category || 'Uncategorized';
        acc[category] = (acc[category] || 0) + (expense.amount || 0);
        return acc;
    }, {});

    return Object.entries(categoryTotals).map(([name, value]) => ({ name, value }));
};

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#AF19FF', '#FF19AF'];

const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
        return (
            <div className="neu-card p-4 border-none bg-neu-base/80 backdrop-blur-sm">
                <p className="font-bold text-neu-text-primary">{`${payload[0].name}: ${payload[0].value.toLocaleString('en-US', { style: 'currency', currency: 'KES' })}`}</p>
            </div>
        );
    }
    return null;
};

export default function ExpenseAnalysis({ expenses, period }) {
    if (!expenses) return <div className="text-neu-text-secondary">Loading expense data...</div>;

    const data = processExpenses(expenses, period);

    if (data.length === 0) {
        return <div className="text-neu-text-secondary h-[350px] flex items-center justify-center">No expense data for this period.</div>;
    }

    return (
        <div style={{ height: 350 }}>
            <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                    <Pie
                        data={data}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        outerRadius={120}
                        fill="#8884d8"
                        dataKey="value"
                        nameKey="name"
                    >
                        {data.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ color: '#A0A0A0' }} />
                </PieChart>
            </ResponsiveContainer>
        </div>
    );
}