
import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { Invoice } from "@/api/entities";
import { User } from "@/api/entities";

const SALES_CHANNELS = [
    { value: 'walk_in', label: 'Walk-in', color: '#3b82f6' },
    { value: 'social_media', label: 'Social Media', color: '#10b981' },
    { value: 'referral', label: 'Referral', color: '#f59e0b' },
    { value: 'website', label: 'Website', color: '#8b5cf6' },
    { value: 'phone_call', label: 'Phone Call', color: '#ef4444' },
    { value: 'email', label: 'Email', color: '#06b6d4' },
    { value: 'other', label: 'Other', color: '#6b7280' }
];

export default function SalesChannelTracker({ period = 'this_month' }) {
    const [salesData, setSalesData] = useState([]);
    const [invoices, setInvoices] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const filterByPeriod = useCallback((invoices, period) => {
        const now = new Date();
        let startDate, endDate;

        switch (period) {
            case 'this_week':
                startDate = new Date(now.setDate(now.getDate() - now.getDay()));
                endDate = new Date();
                break;
            case 'this_month':
                startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                endDate = new Date();
                break;
            case 'last_month':
                startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                endDate = new Date(now.getFullYear(), now.getMonth(), 0);
                break;
            case 'this_quarter':
                const quarter = Math.floor(now.getMonth() / 3);
                startDate = new Date(now.getFullYear(), quarter * 3, 1);
                endDate = new Date();
                break;
            case 'this_year':
                startDate = new Date(now.getFullYear(), 0, 1);
                endDate = new Date();
                break;
            default:
                return invoices;
        }

        return invoices.filter(inv => {
            const invDate = new Date(inv.invoice_date);
            return invDate >= startDate && invDate <= endDate;
        });
    }, []);

    const loadSalesData = useCallback(async () => {
        setIsLoading(true);
        try {
            const user = await User.me();
            const allInvoices = await Invoice.filter({ company_id: user.company_id });
            
            // Filter invoices by period
            const filteredInvoices = filterByPeriod(allInvoices, period);
            setInvoices(filteredInvoices);

            // Process sales by channel
            const channelData = SALES_CHANNELS.map(channel => {
                const channelInvoices = filteredInvoices.filter(inv => 
                    inv.sales_channel === channel.value
                );
                
                const revenue = channelInvoices.reduce((sum, inv) => 
                    sum + (parseFloat(inv.total_amount) || 0), 0
                );

                return {
                    ...channel,
                    count: channelInvoices.length,
                    revenue: revenue
                };
            }).filter(channel => channel.count > 0 || channel.revenue > 0);

            setSalesData(channelData);
        } catch (error) {
            console.error('Error loading sales data:', error);
        }
        setIsLoading(false);
    }, [period, filterByPeriod]);

    useEffect(() => {
        loadSalesData();
    }, [loadSalesData]);

    const totalRevenue = salesData.reduce((sum, channel) => sum + channel.revenue, 0);
    const totalSales = salesData.reduce((sum, channel) => sum + channel.count, 0);

    if (isLoading) {
        return (
            <Card className="neu-card">
                <CardContent className="p-6">
                    <div className="text-center">Loading sales channel data...</div>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-6">
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle>Sales by Channel</CardTitle>
                    <div className="flex gap-4">
                        <Badge className="neu-button">
                            Total Sales: {totalSales}
                        </Badge>
                        <Badge className="neu-button">
                            Total Revenue: KES {totalRevenue.toLocaleString()}
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="grid md:grid-cols-2 gap-6">
                        {/* Pie Chart */}
                        <div className="neu-inset rounded-2xl p-4 h-80">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={salesData}
                                        cx="50%"
                                        cy="50%"
                                        outerRadius={80}
                                        dataKey="revenue"
                                        label={({ label, percent }) => 
                                            `${label}: ${(percent * 100).toFixed(0)}%`
                                        }
                                    >
                                        {salesData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <Tooltip formatter={(value) => `KES ${value.toLocaleString()}`} />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>

                        {/* Bar Chart */}
                        <div className="neu-inset rounded-2xl p-4 h-80">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={salesData}>
                                    <XAxis 
                                        dataKey="label" 
                                        angle={-45} 
                                        textAnchor="end" 
                                        height={60}
                                    />
                                    <YAxis />
                                    <Tooltip formatter={(value) => `KES ${value.toLocaleString()}`} />
                                    <Bar 
                                        dataKey="revenue" 
                                        fill="#4f46e5"
                                        radius={[4, 4, 0, 0]}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Channel Summary Table */}
                    <div className="mt-6 neu-inset rounded-2xl p-4">
                        <div className="grid gap-2">
                            {salesData.map(channel => (
                                <div key={channel.value} className="flex items-center justify-between py-2">
                                    <div className="flex items-center gap-3">
                                        <div 
                                            className="w-4 h-4 rounded-full"
                                            style={{ backgroundColor: channel.color }}
                                        />
                                        <span className="font-medium">{channel.label}</span>
                                    </div>
                                    <div className="flex gap-4 text-sm">
                                        <span>{channel.count} sales</span>
                                        <span className="font-medium">
                                            KES {channel.revenue.toLocaleString()}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
