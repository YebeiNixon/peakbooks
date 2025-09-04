import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Payment } from '@/api/entities';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

export default function RevenueChart() {
    const [revenueData, setRevenueData] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const loadRevenueData = async () => {
            try {
                setIsLoading(true);
                const payments = await Payment.filter({ status: 'completed' });
                
                // Group payments by month
                const monthlyRevenue = {};
                payments.forEach(payment => {
                    if (payment.payment_date) {
                        const date = new Date(payment.payment_date);
                        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
                        const monthName = date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
                        
                        if (!monthlyRevenue[monthKey]) {
                            monthlyRevenue[monthKey] = {
                                month: monthName,
                                revenue: 0
                            };
                        }
                        monthlyRevenue[monthKey].revenue += payment.amount || 0;
                    }
                });

                // Convert to array and sort by date
                const chartData = Object.values(monthlyRevenue)
                    .sort((a, b) => new Date(a.month) - new Date(b.month))
                    .slice(-12); // Show last 12 months

                setRevenueData(chartData);
            } catch (error) {
                console.error('Error loading revenue data:', error);
                setRevenueData([]);
            } finally {
                setIsLoading(false);
            }
        };

        loadRevenueData();
    }, []);

    if (isLoading) {
        return (
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle>Revenue Trend</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="h-64 flex items-center justify-center">
                        <div className="animate-spin w-6 h-6 border-2 border-neu-accent border-t-transparent rounded-full" />
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle>Revenue Trend (Last 12 Months)</CardTitle>
            </CardHeader>
            <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={revenueData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                        <XAxis 
                            dataKey="month" 
                            stroke="#6b7280"
                            fontSize={12}
                        />
                        <YAxis 
                            stroke="#6b7280"
                            fontSize={12}
                            tickFormatter={(value) => `KES ${value.toLocaleString()}`}
                        />
                        <Tooltip 
                            formatter={(value) => [`KES ${value.toLocaleString()}`, 'Revenue']}
                            labelStyle={{ color: '#374151' }}
                            contentStyle={{ 
                                backgroundColor: '#f9fafb', 
                                border: '1px solid #e5e7eb',
                                borderRadius: '8px'
                            }}
                        />
                        <Legend />
                        <Line 
                            type="monotone" 
                            dataKey="revenue" 
                            stroke="#4f46e5" 
                            strokeWidth={3}
                            dot={{ fill: '#4f46e5', strokeWidth: 2, r: 4 }}
                            activeDot={{ r: 6, stroke: '#4f46e5', fill: '#fff' }}
                            name="Monthly Revenue"
                        />
                    </LineChart>
                </ResponsiveContainer>
                {revenueData.length === 0 && (
                    <div className="text-center py-8">
                        <p className="text-gray-500">No revenue data available</p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}