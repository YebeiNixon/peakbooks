import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { format, startOfMonth, getMonth, getYear } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart3 } from "lucide-react";

export default function SalesVsExpensesChart({ invoices = [], expenses = [], isLoading, period }) {
    const generateChartData = () => {
        const dataByMonth = {};

        invoices.forEach(item => {
            const date = new Date(item.invoice_date);
            const monthKey = format(date, "MMM yyyy");
            
            if (!dataByMonth[monthKey]) {
                dataByMonth[monthKey] = { date: startOfMonth(date), sales: 0, expenses: 0 };
            }
            dataByMonth[monthKey].sales += item.total_amount || 0;
        });

        expenses.forEach(item => {
            const date = new Date(item.expense_date);
            const monthKey = format(date, "MMM yyyy");
            
            if (!dataByMonth[monthKey]) {
                dataByMonth[monthKey] = { date: startOfMonth(date), sales: 0, expenses: 0 };
            }
            dataByMonth[monthKey].expenses += item.amount || 0;
        });
        
        return Object.values(dataByMonth)
            .sort((a, b) => a.date.getTime() - b.date.getTime())
            .map(d => ({ ...d, date: format(d.date, "MMM yyyy") }));
    };

    const chartData = generateChartData();
    const totalSales = chartData.reduce((sum, month) => sum + month.sales, 0);
    const totalExpenses = chartData.reduce((sum, month) => sum + month.expenses, 0);

    // ITEM 1: Format numbers with comma separators
    const formatCurrency = (amount) => {
        return Math.round(amount).toLocaleString();
    };

    return (
        <div className="neu-card">
            <CardHeader className="p-6 pb-4">
                <CardTitle className="text-xl font-bold text-neu-text-primary flex items-center gap-3">
                    <div className="w-10 h-10 neu-button rounded-2xl flex items-center justify-center">
                        <BarChart3 className="w-5 h-5 text-neu-accent" />
                    </div>
                    Monthly Sales vs Expenses
                </CardTitle>
                <div className="flex gap-6 text-sm mt-3">
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-green-500 rounded-full shadow-sm"></div>
                        <span className="text-neu-text-secondary">Sales: KES {formatCurrency(totalSales)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-red-500 rounded-full shadow-sm"></div>
                        <span className="text-neu-text-secondary">Expenses: KES {formatCurrency(totalExpenses)}</span>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-6">
                {isLoading ? (
                    <div className="space-y-3">
                        <div className="neu-inset h-4 w-full animate-pulse rounded-lg"></div>
                        <div className="neu-inset h-64 w-full animate-pulse rounded-lg"></div>
                    </div>
                ) : (
                    <div className="h-80 neu-inset rounded-2xl p-4">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#d1d5db" opacity={0.3} />
                                <XAxis 
                                    dataKey="date" 
                                    stroke="#6b7280"
                                    fontSize={12}
                                    interval={chartData.length > 12 ? Math.floor(chartData.length / 12) : 0}
                                />
                                <YAxis 
                                    stroke="#6b7280"
                                    fontSize={12}
                                    formatter={(value) => `KES ${formatCurrency(value)}`}
                                />
                                <Tooltip 
                                    formatter={(value, name) => [
                                        `KES ${formatCurrency(value)}`, 
                                        name === 'sales' ? 'Sales' : 'Expenses'
                                    ]}
                                    labelStyle={{ color: '#2c2c2c' }}
                                    contentStyle={{ 
                                        backgroundColor: '#e0e0e0',
                                        border: 'none',
                                        borderRadius: '16px',
                                        boxShadow: '6px 6px 12px rgba(174, 174, 192, 0.4), -6px -6px 12px rgba(255, 255, 255, 0.8)'
                                    }}
                                />
                                <Legend />
                                <Bar 
                                    dataKey="sales" 
                                    fill="#10b981"
                                    name="Sales"
                                    radius={[4, 4, 0, 0]}
                                />
                                <Bar 
                                    dataKey="expenses" 
                                    fill="#ef4444"
                                    name="Expenses"
                                    radius={[4, 4, 0, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </CardContent>
        </div>
    );
}