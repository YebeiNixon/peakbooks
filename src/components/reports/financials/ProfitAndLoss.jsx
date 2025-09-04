import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TrendingUp, TrendingDown, DollarSign } from 'lucide-react';
import { filterDataByPeriod } from '../utils/date-filters';

export default function ProfitAndLoss({ invoices = [], expenses = [], period = 'this_year' }) {
    
    const filteredInvoices = filterDataByPeriod(invoices, period, 'invoice_date');
    const filteredExpenses = filterDataByPeriod(expenses, period, 'expense_date');

    const totalRevenue = filteredInvoices
        .filter(inv => ['sent', 'paid', 'partially_paid'].includes(inv.status))
        .reduce((sum, inv) => sum + (inv.total_amount || 0), 0);

    const totalExpenses = filteredExpenses
        .reduce((sum, exp) => sum + (exp.amount || 0), 0);
    
    const grossProfit = totalRevenue;
    const netProfit = grossProfit - totalExpenses;
    const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

    const formatCurrency = (amount) => `KES ${Math.abs(amount).toLocaleString(undefined, {minimumFractionDigits: 2})}`;

    return (
        <div className="space-y-6">
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <DollarSign className="w-5 h-5 text-neu-accent" />
                        Profit & Loss Statement
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="font-semibold">Item</TableHead>
                                <TableHead className="text-right font-semibold">Amount</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            <TableRow className="bg-green-50/50">
                                <TableCell className="font-semibold text-green-800">REVENUE</TableCell>
                                <TableCell className="text-right font-semibold text-green-800">
                                    {formatCurrency(totalRevenue)}
                                </TableCell>
                            </TableRow>
                            
                            <TableRow className="border-t-2">
                                <TableCell className="font-semibold">Gross Profit</TableCell>
                                <TableCell className="text-right font-semibold">{formatCurrency(grossProfit)}</TableCell>
                            </TableRow>
                            
                            <TableRow className="bg-red-50/50">
                                <TableCell className="font-semibold text-red-800">EXPENSES</TableCell>
                                <TableCell className="text-right font-semibold text-red-800">
                                    {formatCurrency(totalExpenses)}
                                </TableCell>
                            </TableRow>
                            
                            <TableRow className={`border-t-2 ${netProfit >= 0 ? 'bg-green-100' : 'bg-red-100'}`}>
                                <TableCell className="font-bold text-lg">NET PROFIT</TableCell>
                                <TableCell className={`text-right font-bold text-lg flex items-center justify-end gap-2 ${netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                    {netProfit >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                                    {netProfit >= 0 ? '' : '-'}{formatCurrency(netProfit)}
                                </TableCell>
                            </TableRow>
                        </TableBody>
                    </Table>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                        <div className="neu-card p-4 text-center">
                            <p className="text-sm text-neu-text-secondary">Profit Margin</p>
                            <p className={`text-xl font-bold ${profitMargin >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {profitMargin.toFixed(1)}%
                            </p>
                        </div>
                        <div className="neu-card p-4 text-center">
                            <p className="text-sm text-neu-text-secondary">Total Revenue</p>
                            <p className="text-xl font-bold text-green-600">{formatCurrency(totalRevenue)}</p>
                        </div>
                        <div className="neu-card p-4 text-center">
                            <p className="text-sm text-neu-text-secondary">Total Expenses</p>
                            <p className="text-xl font-bold text-red-600">{formatCurrency(totalExpenses)}</p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}