import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { Skeleton } from '@/components/ui/skeleton';

const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="neu-card p-4">
                <p className="font-bold text-neu-text-primary">{label}</p>
                <p className="text-green-600">{`Income: KES ${payload[0].value.toLocaleString()}`}</p>
                <p className="text-red-500">{`Expenses: KES ${payload[1].value.toLocaleString()}`}</p>
                <p className="text-blue-600 font-medium">{`Net Flow: KES ${payload[2].value.toLocaleString()}`}</p>
            </div>
        );
    }
    return null;
};

export default function ForecastChart({ data, isLoading }) {
    return (
        <Card className="neu-card h-full">
            <CardHeader>
                <CardTitle>Cash Flow Projection</CardTitle>
                <CardDescription>Predicted cash inflows and outflows over the next few months.</CardDescription>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <Skeleton className="h-[400px] w-full neu-inset" />
                ) : (
                    <div className="h-[400px] neu-inset p-4 rounded-2xl">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={data} margin={{ top: 10, right: 30, left: 20, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                                    </linearGradient>
                                    <linearGradient id="colorExpenses" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8}/>
                                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.3} />
                                <XAxis dataKey="month" stroke="#6b7280" />
                                <YAxis stroke="#6b7280" tickFormatter={(value) => `KES ${value/1000}k`} />
                                <Tooltip content={<CustomTooltip />} />
                                <Legend />
                                <Area type="monotone" dataKey="income" stroke="#10b981" fillOpacity={1} fill="url(#colorIncome)" name="Projected Income" />
                                <Area type="monotone" dataKey="expenses" stroke="#ef4444" fillOpacity={1} fill="url(#colorExpenses)" name="Projected Expenses" />
                                <Area type="monotone" dataKey="netFlow" stroke="#3b82f6" fill="transparent" name="Net Cash Flow" strokeWidth={3} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}