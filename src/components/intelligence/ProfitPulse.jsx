import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { TrendingUp, TrendingDown, AlertTriangle, Target, DollarSign } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Invoice } from '@/api/entities';
import { Customer } from '@/api/entities';
import { Item } from '@/api/entities';

export default function ProfitPulse({ companyProfile }) {
    const [profitData, setProfitData] = useState([]);
    const [alerts, setAlerts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        analyzeProfitMargins();
    }, []);

    const analyzeProfitMargins = async () => {
        setIsLoading(true);
        try {
            const [invoices, customers, items] = await Promise.all([
                Invoice.list('-invoice_date', 100),
                Customer.list(),
                Item.list()
            ]);

            // Calculate profit margins by customer
            const customerProfits = {};
            const itemProfits = {};
            const newAlerts = [];

            invoices.forEach(invoice => {
                if (invoice.line_items) {
                    invoice.line_items.forEach(lineItem => {
                        const item = items.find(i => i.id === lineItem.item_id);
                        const revenue = lineItem.total || 0;
                        const cost = (lineItem.cost_price || item?.unit_cost || 0) * (lineItem.quantity || 0);
                        const profit = revenue - cost;
                        const margin = revenue > 0 ? (profit / revenue) * 100 : 0;

                        // Customer profit tracking
                        if (!customerProfits[invoice.customer_id]) {
                            customerProfits[invoice.customer_id] = {
                                customer_name: invoice.client_name,
                                total_revenue: 0,
                                total_cost: 0,
                                total_profit: 0,
                                invoice_count: 0
                            };
                        }

                        customerProfits[invoice.customer_id].total_revenue += revenue;
                        customerProfits[invoice.customer_id].total_cost += cost;
                        customerProfits[invoice.customer_id].total_profit += profit;
                        customerProfits[invoice.customer_id].invoice_count++;

                        // Item profit tracking
                        if (!itemProfits[lineItem.item_id]) {
                            itemProfits[lineItem.item_id] = {
                                item_name: lineItem.description || item?.item_name,
                                total_revenue: 0,
                                total_cost: 0,
                                total_profit: 0,
                                units_sold: 0
                            };
                        }

                        itemProfits[lineItem.item_id].total_revenue += revenue;
                        itemProfits[lineItem.item_id].total_cost += cost;
                        itemProfits[lineItem.item_id].total_profit += profit;
                        itemProfits[lineItem.item_id].units_sold += lineItem.quantity || 0;

                        // Generate alerts for low margins
                        if (margin < 15 && revenue > 1000) {
                            newAlerts.push({
                                type: 'low_margin',
                                message: `Low profit margin (${margin.toFixed(1)}%) on ${lineItem.description}`,
                                severity: 'warning',
                                customer: invoice.client_name,
                                item: lineItem.description,
                                margin: margin
                            });
                        }
                    });
                }
            });

            // Calculate customer profit margins and identify top/bottom performers
            const customerData = Object.values(customerProfits).map(customer => {
                const margin = customer.total_revenue > 0 ? (customer.total_profit / customer.total_revenue) * 100 : 0;
                return { ...customer, margin };
            }).sort((a, b) => b.margin - a.margin);

            // Calculate item profit margins
            const itemData = Object.values(itemProfits).map(item => {
                const margin = item.total_revenue > 0 ? (item.total_profit / item.total_revenue) * 100 : 0;
                return { ...item, margin };
            }).sort((a, b) => b.total_profit - a.total_profit);

            // Generate more alerts
            const avgMargin = customerData.reduce((sum, c) => sum + c.margin, 0) / customerData.length;
            const lowMarginCustomers = customerData.filter(c => c.margin < avgMargin * 0.7);
            
            lowMarginCustomers.forEach(customer => {
                newAlerts.push({
                    type: 'customer_margin',
                    message: `${customer.customer_name} has below-average profit margin (${customer.margin.toFixed(1)}%)`,
                    severity: 'info',
                    customer: customer.customer_name,
                    margin: customer.margin,
                    suggestion: 'Consider reviewing pricing or negotiating better terms'
                });
            });

            setProfitData({
                customers: customerData.slice(0, 10),
                items: itemData.slice(0, 10),
                averageMargin: avgMargin,
                totalProfit: Object.values(customerProfits).reduce((sum, c) => sum + c.total_profit, 0),
                totalRevenue: Object.values(customerProfits).reduce((sum, c) => sum + c.total_revenue, 0)
            });

            setAlerts(newAlerts.slice(0, 5)); // Top 5 alerts

        } catch (error) {
            console.error('Error analyzing profit margins:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const getMarginColor = (margin) => {
        if (margin >= 30) return '#10b981'; // Green - excellent
        if (margin >= 20) return '#f59e0b'; // Yellow - good
        if (margin >= 10) return '#f97316'; // Orange - fair
        return '#ef4444'; // Red - poor
    };

    const getMarginLabel = (margin) => {
        if (margin >= 30) return 'Excellent';
        if (margin >= 20) return 'Good';
        if (margin >= 10) return 'Fair';
        return 'Poor';
    };

    if (isLoading) {
        return (
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Target className="w-5 h-5 text-neu-accent" />
                        Profit Pulse
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="animate-pulse space-y-4">
                        <div className="h-4 bg-neu-inset rounded w-3/4"></div>
                        <div className="h-32 bg-neu-inset rounded"></div>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Target className="w-5 h-5 text-neu-accent" />
                    Profit Pulse - Real-time Margin Analysis
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Key Metrics */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="neu-inset p-4 rounded-xl text-center">
                        <DollarSign className="w-6 h-6 mx-auto text-green-600 mb-2" />
                        <div className="text-sm text-neu-text-secondary">Total Profit</div>
                        <div className="text-xl font-bold text-neu-text-primary">
                            KES {profitData.totalProfit?.toLocaleString() || '0'}
                        </div>
                    </div>
                    
                    <div className="neu-inset p-4 rounded-xl text-center">
                        <TrendingUp className="w-6 h-6 mx-auto text-blue-600 mb-2" />
                        <div className="text-sm text-neu-text-secondary">Average Margin</div>
                        <div className="text-xl font-bold text-neu-text-primary">
                            {profitData.averageMargin?.toFixed(1) || '0'}%
                        </div>
                    </div>

                    <div className="neu-inset p-4 rounded-xl text-center">
                        <AlertTriangle className="w-6 h-6 mx-auto text-orange-600 mb-2" />
                        <div className="text-sm text-neu-text-secondary">Profit Alerts</div>
                        <div className="text-xl font-bold text-neu-text-primary">
                            {alerts.length}
                        </div>
                    </div>
                </div>

                {/* Top Customers by Profit Margin */}
                <div className="neu-inset p-4 rounded-xl">
                    <h4 className="font-medium text-neu-text-primary mb-4">
                        Customer Profit Margins
                    </h4>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={profitData.customers || []}>
                                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                                <XAxis 
                                    dataKey="customer_name" 
                                    tick={{ fontSize: 10 }}
                                    angle={-45}
                                    textAnchor="end"
                                    height={60}
                                />
                                <YAxis 
                                    tick={{ fontSize: 12 }}
                                    tickFormatter={(value) => `${value}%`}
                                />
                                <Tooltip
                                    formatter={(value, name) => [
                                        `${value.toFixed(1)}%`, 
                                        'Profit Margin'
                                    ]}
                                    labelFormatter={(label) => `Customer: ${label}`}
                                    contentStyle={{
                                        backgroundColor: '#e0e0e0',
                                        border: 'none',
                                        borderRadius: '16px',
                                        boxShadow: '6px 6px 12px rgba(174, 174, 192, 0.4), -6px -6px 12px rgba(255, 255, 255, 0.8)'
                                    }}
                                />
                                <Bar dataKey="margin" radius={[4, 4, 0, 0]}>
                                    {profitData.customers?.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={getMarginColor(entry.margin)} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Top Profit Items */}
                <div className="neu-inset p-4 rounded-xl">
                    <h4 className="font-medium text-neu-text-primary mb-4">
                        Most Profitable Items
                    </h4>
                    <div className="space-y-3">
                        {profitData.items?.slice(0, 5).map((item, index) => (
                            <div key={index} className="flex justify-between items-center">
                                <div className="flex-1">
                                    <h5 className="font-medium text-neu-text-primary text-sm">
                                        {item.item_name}
                                    </h5>
                                    <p className="text-xs text-neu-text-secondary">
                                        {item.units_sold} units sold
                                    </p>
                                </div>
                                <div className="text-right">
                                    <div className="font-semibold text-neu-text-primary">
                                        KES {item.total_profit.toLocaleString()}
                                    </div>
                                    <Badge className={`text-xs ${item.margin >= 25 ? 'bg-green-100 text-green-800' : item.margin >= 15 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>
                                        {item.margin.toFixed(1)}% margin
                                    </Badge>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Profit Alerts */}
                {alerts.length > 0 && (
                    <div className="space-y-3">
                        <h4 className="font-medium text-neu-text-primary">
                            Profit Alerts & Recommendations
                        </h4>
                        {alerts.map((alert, index) => (
                            <Alert key={index} className={`${
                                alert.severity === 'warning' ? 'border-yellow-200 bg-yellow-50' : 
                                alert.severity === 'error' ? 'border-red-200 bg-red-50' : 
                                'border-blue-200 bg-blue-50'
                            }`}>
                                <AlertTriangle className={`h-4 w-4 ${
                                    alert.severity === 'warning' ? 'text-yellow-600' : 
                                    alert.severity === 'error' ? 'text-red-600' : 
                                    'text-blue-600'
                                }`} />
                                <AlertDescription className={`${
                                    alert.severity === 'warning' ? 'text-yellow-800' : 
                                    alert.severity === 'error' ? 'text-red-800' : 
                                    'text-blue-800'
                                }`}>
                                    <strong>{alert.message}</strong>
                                    {alert.suggestion && (
                                        <p className="mt-1 text-sm">{alert.suggestion}</p>
                                    )}
                                </AlertDescription>
                            </Alert>
                        ))}
                    </div>
                )}

                {/* Actionable Insights */}
                <div className="neu-inset p-4 rounded-xl">
                    <h4 className="font-medium text-neu-text-primary mb-3">
                        💡 Actionable Insights:
                    </h4>
                    <ul className="text-sm text-neu-text-secondary space-y-2">
                        <li className="flex items-start gap-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
                            <span>Focus on high-margin customers like {profitData.customers?.[0]?.customer_name} for growth</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <div className="w-2 h-2 bg-yellow-500 rounded-full mt-2 flex-shrink-0"></div>
                            <span>Review pricing for items with margins below 15%</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                            <span>Consider negotiating better supplier terms for low-margin items</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <div className="w-2 h-2 bg-purple-500 rounded-full mt-2 flex-shrink-0"></div>
                            <span>Upsell complementary high-margin products to existing customers</span>
                        </li>
                    </ul>
                </div>
            </CardContent>
        </Card>
    );
}