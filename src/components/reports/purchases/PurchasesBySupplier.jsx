import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Building2 } from 'lucide-react';
import { filterDataByPeriod } from '../utils/date-filters';

export default function PurchasesBySupplier({ expenses = [], suppliers = [], period = 'this_month' }) {
    const filteredExpenses = filterDataByPeriod(expenses, period, 'expense_date');
    
    const calculatePurchasesBySupplier = () => {
        const supplierData = {};
        
        // Initialize supplier data
        suppliers.forEach(supplier => {
            supplierData[supplier.id] = {
                supplier_id: supplier.id,
                supplier_name: supplier.supplier_name,
                total_amount: 0,
                transaction_count: 0,
                average_amount: 0
            };
        });

        // Process expenses that have supplier_id
        filteredExpenses.forEach(expense => {
            if (expense.supplier_id && supplierData[expense.supplier_id]) {
                const amount = parseFloat(expense.amount) || 0;
                supplierData[expense.supplier_id].total_amount += amount;
                supplierData[expense.supplier_id].transaction_count += 1;
            }
        });

        // Calculate averages and filter out zero amounts
        const finalData = Object.values(supplierData)
            .filter(supplier => supplier.total_amount > 0)
            .map(supplier => ({
                ...supplier,
                average_amount: supplier.transaction_count > 0 
                    ? supplier.total_amount / supplier.transaction_count 
                    : 0
            }))
            .sort((a, b) => b.total_amount - a.total_amount);

        return finalData;
    };

    const supplierPurchases = calculatePurchasesBySupplier();
    const formatCurrency = (amount) => `KES ${amount.toLocaleString(undefined, {minimumFractionDigits: 2})}`;
    
    const totalPurchases = supplierPurchases.reduce((sum, supplier) => sum + supplier.total_amount, 0);

    if (supplierPurchases.length === 0) {
        return (
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Building2 className="w-5 h-5 text-neu-accent" />
                        Purchases by Supplier
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-8">
                        <Building2 className="w-16 h-16 text-neu-text-secondary mx-auto mb-4" />
                        <p className="text-neu-text-secondary">
                            No supplier purchases found for the selected period.
                        </p>
                        <p className="text-sm text-neu-text-secondary mt-2">
                            Ensure expenses are linked to suppliers to see this report.
                        </p>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-6">
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Building2 className="w-5 h-5 text-neu-accent" />
                        Purchases by Supplier
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="neu-inset p-4 mb-6 rounded-lg">
                        <h3 className="text-xl font-bold text-center">
                            Total Purchases: {formatCurrency(totalPurchases)}
                        </h3>
                        <p className="text-center text-neu-text-secondary">
                            Across {supplierPurchases.length} supplier{supplierPurchases.length !== 1 ? 's' : ''}
                        </p>
                    </div>

                    {/* Chart */}
                    <div className="h-64 neu-inset rounded-2xl p-4 mb-6">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={supplierPurchases.slice(0, 10)}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#d1d5db" opacity={0.3} />
                                <XAxis 
                                    dataKey="supplier_name" 
                                    stroke="#6b7280"
                                    fontSize={12}
                                    angle={-45}
                                    textAnchor="end"
                                    height={80}
                                />
                                <YAxis 
                                    stroke="#6b7280"
                                    fontSize={12}
                                    formatter={(value) => `KES ${value.toLocaleString()}`}
                                />
                                <Tooltip 
                                    formatter={(value) => [formatCurrency(value), 'Total Purchases']}
                                    labelStyle={{ color: '#2c2c2c' }}
                                    contentStyle={{ 
                                        backgroundColor: '#e0e0e0',
                                        border: 'none',
                                        borderRadius: '16px',
                                        boxShadow: '6px 6px 12px rgba(174, 174, 192, 0.4), -6px -6px 12px rgba(255, 255, 255, 0.8)'
                                    }}
                                />
                                <Bar 
                                    dataKey="total_amount" 
                                    fill="#ef4444"
                                    radius={[4, 4, 0, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>

                    {/* Detailed table */}
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Supplier</TableHead>
                                    <TableHead className="text-center">Transactions</TableHead>
                                    <TableHead className="text-right">Total Amount</TableHead>
                                    <TableHead className="text-right">Average Amount</TableHead>
                                    <TableHead className="text-right">% of Total</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {supplierPurchases.map((supplier, index) => (
                                    <TableRow key={supplier.supplier_id}>
                                        <TableCell className="font-medium">{supplier.supplier_name}</TableCell>
                                        <TableCell className="text-center">{supplier.transaction_count}</TableCell>
                                        <TableCell className="text-right font-semibold">{formatCurrency(supplier.total_amount)}</TableCell>
                                        <TableCell className="text-right">{formatCurrency(supplier.average_amount)}</TableCell>
                                        <TableCell className="text-right">
                                            {((supplier.total_amount / totalPurchases) * 100).toFixed(1)}%
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}