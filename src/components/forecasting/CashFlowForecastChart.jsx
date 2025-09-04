import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, TrendingDown } from 'lucide-react';

export default function CashFlowForecastChart({ forecastData, period }) {
    if (!forecastData || forecastData.length === 0) {
        return (
            <Card className="neu-card">
                <CardContent className="p-6 text-center">
                    <p className="text-neu-text-secondary">No forecast data available</p>
                </CardContent>
            </Card>
        );
    }

    const formatCurrency = (value) => `KES ${value.toLocaleString()}`;
    
    const minValue = Math.min(...forecastData.map(d => Math.min(d.inflow, d.outflow, d.netCashFlow)));
    const maxValue = Math.max(...forecastData.map(d => Math.max(d.inflow, d.outflow, d.netCashFlow)));

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-neu-accent" />
                    Cash Flow Forecast - {period}
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="h-80 neu-inset rounded-2xl p-4">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={forecastData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#d1d5db" opacity={0.3} />
                            <XAxis 
                                dataKey="period" 
                                stroke="#6b7280" 
                                fontSize={12}
                            />
                            <YAxis 
                                stroke="#6b7280" 
                                fontSize={12}
                                tickFormatter={formatCurrency}
                                domain={[Math.min(minValue * 1.1, 0), maxValue * 1.1]}
                            />
                            <Tooltip 
                                formatter={(value, name) => [
                                    formatCurrency(value), 
                                    name === 'inflow' ? 'Cash Inflow' :
                                    name === 'outflow' ? 'Cash Outflow' : 'Net Cash Flow'
                                ]}
                                labelStyle={{ color: '#2c2c2c' }}
                                contentStyle={{ 
                                    backgroundColor: '#e0e0e0',
                                    border: 'none',
                                    borderRadius: '16px',
                                    boxShadow: '6px 6px 12px rgba(174, 174, 192, 0.4), -6px -6px 12px rgba(255, 255, 255, 0.8)'
                                }}
                            />
                            
                            {/* Cash Inflow */}
                            <Area 
                                type="monotone" 
                                dataKey="inflow" 
                                stackId="1"
                                stroke="#10b981" 
                                fill="#10b981" 
                                fillOpacity={0.3}
                                strokeWidth={2}
                            />
                            
                            {/* Cash Outflow */}
                            <Area 
                                type="monotone" 
                                dataKey="outflow" 
                                stackId="2"
                                stroke="#ef4444" 
                                fill="#ef4444" 
                                fillOpacity={0.3}
                                strokeWidth={2}
                            />
                            
                            {/* Net Cash Flow Line */}
                            <Line 
                                type="monotone" 
                                dataKey="netCashFlow" 
                                stroke="#4f46e5" 
                                strokeWidth={3}
                                dot={{ fill: '#4f46e5', strokeWidth: 2, r: 4 }}
                                activeDot={{ r: 6, stroke: '#4f46e5', strokeWidth: 2 }}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                {/* Legend and Summary */}
                <div className="mt-4 flex justify-center gap-6 text-sm">
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-green-500 opacity-50 rounded"></div>
                        <span>Cash Inflow</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-red-500 opacity-50 rounded"></div>
                        <span>Cash Outflow</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-indigo-600 rounded"></div>
                        <span>Net Cash Flow</span>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}