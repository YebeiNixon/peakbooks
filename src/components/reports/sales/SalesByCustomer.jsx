import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users, TrendingUp } from 'lucide-react';
import { filterDataByPeriod } from '../utils/date-filters';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function SalesByCustomer({ invoices = [], period = 'this_year' }) {
    // ITEM #25 & #31: Fix sales by customer report
    const filteredInvoices = filterDataByPeriod(invoices, period, 'invoice_date');
    
    const customerSales = filteredInvoices
        .filter(inv => inv.status !== 'draft' && inv.status !== 'cancelled')
        .reduce((acc, invoice) => {
            const customerName = invoice.client_name || 'Unknown Customer';
            if (!acc[customerName]) {
                acc[customerName] = {
                    customer_name: customerName,
                    total_sales: 0,
                    invoice_count: 0,
                    average_invoice: 0,
                    last_invoice_date: null
                };
            }
            
            const amount = parseFloat(invoice.total_amount) || 0;
            acc[customerName].total_sales += amount;
            acc[customerName].invoice_count += 1;
            
            const invoiceDate = new Date(invoice.invoice_date);
            if (!acc[customerName].last_invoice_date || invoiceDate > acc[customerName].last_invoice_date) {
                acc[customerName].last_invoice_date = invoiceDate;
            }
            
            return acc;
        }, {});

    // Calculate average invoice values and sort by total sales
    const salesData = Object.values(customerSales)
        .map(customer => ({
            ...customer,
            average_invoice: customer.total_sales / customer.invoice_count
        }))
        .sort((a, b) => b.total_sales - a.total_sales);

    const totalSales = salesData.reduce((sum, customer) => sum + customer.total_sales, 0);
    
    // Prepare chart data (top 10 customers)
    const chartData = salesData.slice(0, 10).map(customer => ({
        name: customer.customer_name.length > 15 
            ? customer.customer_name.substring(0, 15) + '...' 
            : customer.customer_name,
        sales: customer.total_sales
    }));

    const formatCurrency = (amount) => `KES ${amount.toLocaleString(undefined, {minimumFractionDigits: 2})}`;

    return (
        <div className="space-y-6">
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Users className="w-5 h-5 text-neu-accent" />
                        Sales by Customer Report
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {salesData.length > 0 ? (
                        <>
                            {/* Chart */}
                            <div className="h-64 mb-6 neu-inset rounded-2xl p-4">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={chartData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#d1d5db" opacity={0.3} />
                                        <XAxis 
                                            dataKey="name" 
                                            stroke="#6b7280"
                                            fontSize={12}
                                            angle={-45}
                                            textAnchor="end"
                                            height={60}
                                        />
                                        <YAxis 
                                            stroke="#6b7280"
                                            fontSize={12}
                                            formatter={(value) => `${(value / 1000).toFixed(0)}K`}
                                        />
                                        <Tooltip 
                                            formatter={(value) => [formatCurrency(value), 'Sales']}
                                            contentStyle={{ 
                                                backgroundColor: '#e0e0e0',
                                                border: 'none',
                                                borderRadius: '16px',
                                                boxShadow: '6px 6px 12px rgba(174, 174, 192, 0.4), -6px -6px 12px rgba(255, 255, 255, 0.8)'
                                            }}
                                        />
                                        <Bar dataKey="sales" fill="#10b981" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>

                            {/* Table */}
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Customer Name</TableHead>
                                            <TableHead className="text-right">Total Sales</TableHead>
                                            <TableHead className="text-right">Invoices</TableHead>
                                            <TableHead className="text-right">Average Invoice</TableHead>
                                            <TableHead className="text-right">% of Total</TableHead>
                                            <TableHead className="text-right">Last Invoice</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {salesData.map((customer, index) => (
                                            <TableRow key={customer.customer_name}>
                                                <TableCell className="font-medium">
                                                    <div className="flex items-center gap-2">
                                                        {index < 3 && <TrendingUp className="w-4 h-4 text-green-600" />}
                                                        {customer.customer_name}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-right font-semibold">
                                                    {formatCurrency(customer.total_sales)}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {customer.invoice_count}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {formatCurrency(customer.average_invoice)}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {((customer.total_sales / totalSales) * 100).toFixed(1)}%
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {customer.last_invoice_date ? customer.last_invoice_date.toLocaleDateString() : 'N/A'}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </>
                    ) : (
                        <div className="text-center py-8">
                            <Users className="w-12 h-12 text-neu-text-secondary mx-auto mb-4" />
                            <p className="text-neu-text-secondary">No customer sales data found.</p>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Summary Cards */}
            {salesData.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Card className="neu-card">
                        <CardContent className="p-4 text-center">
                            <p className="text-sm text-neu-text-secondary">Total Customers</p>
                            <p className="text-2xl font-bold text-neu-text-primary">{salesData.length}</p>
                        </CardContent>
                    </Card>
                    <Card className="neu-card">
                        <CardContent className="p-4 text-center">
                            <p className="text-sm text-neu-text-secondary">Total Sales</p>
                            <p className="text-2xl font-bold text-green-600">{formatCurrency(totalSales)}</p>
                        </CardContent>
                    </Card>
                    <Card className="neu-card">
                        <CardContent className="p-4 text-center">
                            <p className="text-sm text-neu-text-secondary">Top Customer</p>
                            <p className="text-lg font-semibold text-neu-text-primary">
                                {salesData[0]?.customer_name.substring(0, 20) || 'N/A'}
                            </p>
                        </CardContent>
                    </Card>
                    <Card className="neu-card">
                        <CardContent className="p-4 text-center">
                            <p className="text-sm text-neu-text-secondary">Average Sale</p>
                            <p className="text-2xl font-bold text-blue-600">
                                {formatCurrency(totalSales / salesData.length)}
                            </p>
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
    );
}