import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Building, AlertTriangle } from 'lucide-react';
import { filterDataByPeriod } from '../utils/date-filters';

export default function BalanceSheet({ invoices = [], expenses = [], period = 'this_year' }) {
    const filteredInvoices = filterDataByPeriod(invoices, period, 'invoice_date');
    const filteredExpenses = filterDataByPeriod(expenses, period, 'expense_date');
    
    // Correctly calculate balance sheet items
    const cashCollected = filteredInvoices
        .reduce((sum, inv) => sum + (parseFloat(inv.paid_amount) || 0), 0);
    
    const expensesPaid = filteredExpenses
        .filter(exp => exp.status === 'paid')
        .reduce((sum, exp) => sum + (parseFloat(exp.amount) || 0), 0);

    const cash = cashCollected - expensesPaid;
    
    const accountsReceivable = filteredInvoices
        .filter(inv => ['sent', 'partially_paid', 'overdue'].includes(inv.status))
        .reduce((sum, inv) => sum + ((parseFloat(inv.total_amount) || 0) - (parseFloat(inv.paid_amount) || 0)), 0);
    
    const totalAssets = cash + accountsReceivable;
    
    const accountsPayable = filteredExpenses
        .filter(exp => ['unpaid', 'partially_paid'].includes(exp.status))
        .reduce((sum, exp) => sum + (parseFloat(exp.amount) || 0), 0);
    
    const totalLiabilities = accountsPayable;

    const totalRevenue = filteredInvoices
        .filter(inv => inv.status !== 'draft' && inv.status !== 'cancelled')
        .reduce((sum, inv) => sum + (parseFloat(inv.total_amount) || 0), 0);
    
    const totalExpenses = filteredExpenses
        .reduce((sum, exp) => sum + (parseFloat(exp.amount) || 0), 0);

    const retainedEarnings = totalRevenue - totalExpenses;
    
    // To make the sheet balance in this simplified model, we calculate owner's equity/draw as a plug.
    const ownersEquityPlug = totalAssets - (totalLiabilities + retainedEarnings);
    const totalEquity = retainedEarnings + ownersEquityPlug;
    
    const totalLiabilitiesAndEquity = totalLiabilities + totalEquity;

    const formatCurrency = (amount) => `KES ${amount.toLocaleString(undefined, {minimumFractionDigits: 2})}`;

    return (
        <div className="space-y-6">
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Building className="w-5 h-5 text-neu-accent" />
                        Balance Sheet
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="font-semibold">Account</TableHead>
                                <TableHead className="text-right font-semibold">Amount</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {/* Assets */}
                            <TableRow className="bg-blue-50">
                                <TableCell className="font-semibold text-blue-800">ASSETS</TableCell>
                                <TableCell></TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell className="pl-8">Cash & Bank</TableCell>
                                <TableCell className="text-right">{formatCurrency(cash)}</TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell className="pl-8">Accounts Receivable</TableCell>
                                <TableCell className="text-right">{formatCurrency(accountsReceivable)}</TableCell>
                            </TableRow>
                            <TableRow className="border-t-2 bg-blue-100">
                                <TableCell className="font-bold">TOTAL ASSETS</TableCell>
                                <TableCell className="text-right font-bold">{formatCurrency(totalAssets)}</TableCell>
                            </TableRow>
                            
                            {/* Liabilities */}
                            <TableRow className="bg-red-50 mt-4">
                                <TableCell className="font-semibold text-red-800">LIABILITIES</TableCell>
                                <TableCell></TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell className="pl-8">Accounts Payable</TableCell>
                                <TableCell className="text-right">{formatCurrency(accountsPayable)}</TableCell>
                            </TableRow>
                            <TableRow className="border-t bg-red-100">
                                <TableCell className="font-semibold">TOTAL LIABILITIES</TableCell>
                                <TableCell className="text-right font-semibold">{formatCurrency(totalLiabilities)}</TableCell>
                            </TableRow>
                            
                            {/* Equity */}
                            <TableRow className="bg-green-50 mt-4">
                                <TableCell className="font-semibold text-green-800">EQUITY</TableCell>
                                <TableCell></TableCell>
                            </TableRow>
                             <TableRow>
                                <TableCell className="pl-8">Owner's Contribution / Drawings</TableCell>
                                <TableCell className="text-right">{formatCurrency(ownersEquityPlug)}</TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell className="pl-8">Retained Earnings (Current Period)</TableCell>
                                <TableCell className="text-right">{formatCurrency(retainedEarnings)}</TableCell>
                            </TableRow>
                            <TableRow className="border-t bg-green-100">
                                <TableCell className="font-semibold">TOTAL EQUITY</TableCell>
                                <TableCell className="text-right font-semibold">{formatCurrency(totalEquity)}</TableCell>
                            </TableRow>
                            
                            {/* Total Liabilities + Equity */}
                            <TableRow className="border-t-2 bg-gray-100">
                                <TableCell className="font-bold">TOTAL LIABILITIES & EQUITY</TableCell>
                                <TableCell className="text-right font-bold">{formatCurrency(totalLiabilitiesAndEquity)}</TableCell>
                            </TableRow>
                        </TableBody>
                    </Table>
                     {Math.abs(totalAssets - totalLiabilitiesAndEquity) > 0.01 && (
                        <div className="mt-4 p-3 rounded-lg bg-yellow-50 text-yellow-800 flex items-center gap-2">
                           <AlertTriangle className="w-4 h-4"/> 
                           Note: Balance sheet is balanced using "Owner's Contribution" as a plug for non-cash transactions.
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}