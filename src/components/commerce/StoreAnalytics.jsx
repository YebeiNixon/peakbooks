import React, { useState, useEffect } from 'react';
import { OnlineOrder } from '@/api/entities/OnlineOrder';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, ShoppingCart, DollarSign, Users } from 'lucide-react';

export default function StoreAnalytics({ storeId }) {
    const [analytics, setAnalytics] = useState({
        totalOrders: 0,
        totalRevenue: 0,
        averageOrderValue: 0,
        topProducts: [],
        dailySales: [],
        orderStatusBreakdown: []
    });
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        loadAnalytics();
    }, [storeId]);

    const loadAnalytics = async () => {
        setIsLoading(true);
        try {
            const orders = await OnlineOrder.filter({ store_id: storeId });
            
            const totalOrders = orders.length;
            const totalRevenue = orders.reduce((sum, order) => sum + order.total_amount, 0);
            const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

            // Process daily sales data
            const salesByDate = {};
            orders.forEach(order => {
                const date = new Date(order.created_date).toISOString().split('T')[0];
                salesByDate[date] = (salesByDate[date] || 0) + order.total_amount;
            });

            const dailySales = Object.entries(salesByDate)
                .map(([date, amount]) => ({ date, amount }))
                .sort((a, b) => new Date(a.date) - new Date(b.date))
                .slice(-7); // Last 7 days

            // Order status breakdown
            const statusCounts = {};
            orders.forEach(order => {
                statusCounts[order.order_status] = (statusCounts[order.order_status] || 0) + 1;
            });

            const orderStatusBreakdown = Object.entries(statusCounts).map(([status, count]) => ({
                name: status.replace('_', ' ').toUpperCase(),
                value: count
            }));

            setAnalytics({
                totalOrders,
                totalRevenue,
                averageOrderValue,
                dailySales,
                orderStatusBreakdown
            });
        } catch (error) {
            console.error("Error loading analytics:", error);
        } finally {
            setIsLoading(false);
        }
    };

    if (isLoading) {
        return <div>Loading analytics...</div>;
    }

    const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

    return (
        <div className="space-y-6">
            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="neu-card">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
                        <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{analytics.totalOrders}</div>
                    </CardContent>
                </Card>
                
                <Card className="neu-card">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">KES {analytics.totalRevenue.toLocaleString()}</div>
                    </CardContent>
                </Card>
                
                <Card className="neu-card">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Avg. Order Value</CardTitle>
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">KES {Math.round(analytics.averageOrderValue).toLocaleString()}</div>
                    </CardContent>
                </Card>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="neu-card">
                    <CardHeader>
                        <CardTitle>Daily Sales (Last 7 Days)</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={analytics.dailySales}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="date" />
                                <YAxis />
                                <Tooltip formatter={(value) => [`KES ${value.toLocaleString()}`, 'Sales']} />
                                <Bar dataKey="amount" fill="#8884d8" />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                <Card className="neu-card">
                    <CardHeader>
                        <CardTitle>Order Status Breakdown</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={analytics.orderStatusBreakdown}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                    outerRadius={80}
                                    fill="#8884d8"
                                    dataKey="value"
                                >
                                    {analytics.orderStatusBreakdown.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}