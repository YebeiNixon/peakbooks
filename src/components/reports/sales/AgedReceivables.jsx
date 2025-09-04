import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Clock } from 'lucide-react';
import { differenceInDays, format } from 'date-fns';

export default function AgedReceivables({ invoices = [] }) {
    const calculateAgedReceivables = () => {
        const today = new Date();
        const aged = {
            current: [],
            days_1_30: [],
            days_31_60: [],
            days_61_90: [],
            days_over_90: []
        };

        // Filter only unpaid/partially paid invoices
        const unpaidInvoices = invoices.filter(inv => 
            inv.status !== 'paid' && 
            inv.status !== 'cancelled' && 
            inv.status !== 'draft' &&
            inv.due_date // Must have a due date
        );

        unpaidInvoices.forEach(invoice => {
            const dueDate = new Date(invoice.due_date);
            const daysOverdue = differenceInDays(today, dueDate);
            const balance = parseFloat(invoice.balance_due || invoice.total_amount) || 0;

            const ageItem = {
                customer: invoice.client_name,
                invoice_number: invoice.invoice_number,
                invoice_date: format(new Date(invoice.invoice_date), 'MMM dd, yyyy'),
                due_date: format(dueDate, 'MMM dd, yyyy'),
                amount: balance,
                days_overdue: Math.max(0, daysOverdue)
            };

            if (daysOverdue <= 0) {
                aged.current.push(ageItem);
            } else if (daysOverdue <= 30) {
                aged.days_1_30.push(ageItem);
            } else if (daysOverdue <= 60) {
                aged.days_31_60.push(ageItem);
            } else if (daysOverdue <= 90) {
                aged.days_61_90.push(ageItem);
            } else {
                aged.days_over_90.push(ageItem);
            }
        });

        return aged;
    };

    const agedData = calculateAgedReceivables();
    
    const formatCurrency = (amount) => `KES ${amount.toLocaleString(undefined, {minimumFractionDigits: 2})}`;
    
    const getTotalForPeriod = (items) => items.reduce((sum, item) => sum + item.amount, 0);
    
    const totals = {
        current: getTotalForPeriod(agedData.current),
        days_1_30: getTotalForPeriod(agedData.days_1_30),
        days_31_60: getTotalForPeriod(agedData.days_31_60),
        days_61_90: getTotalForPeriod(agedData.days_61_90),
        days_over_90: getTotalForPeriod(agedData.days_over_90)
    };

    const grandTotal = Object.values(totals).reduce((sum, total) => sum + total, 0);

    const renderAgeSection = (title, items, bgColor) => (
        <div className="mb-6">
            <h3 className={`font-semibold text-lg mb-2 p-2 rounded ${bgColor}`}>{title}</h3>
            {items.length > 0 ? (
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Customer</TableHead>
                            <TableHead>Invoice #</TableHead>
                            <TableHead>Invoice Date</TableHead>
                            <TableHead>Due Date</TableHead>
                            <TableHead>Days Overdue</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {items.map((item, index) => (
                            <TableRow key={index}>
                                <TableCell>{item.customer}</TableCell>
                                <TableCell>{item.invoice_number}</TableCell>
                                <TableCell>{item.invoice_date}</TableCell>
                                <TableCell>{item.due_date}</TableCell>
                                <TableCell>{item.days_overdue} days</TableCell>
                                <TableCell className="text-right font-medium">{formatCurrency(item.amount)}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            ) : (
                <p className="text-neu-text-secondary p-4 text-center">No invoices in this age group</p>
            )}
        </div>
    );

    return (
        <div className="space-y-6">
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Clock className="w-5 h-5 text-neu-accent" />
                        Aged Receivables Analysis
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {/* Summary */}
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
                        <div className="neu-inset p-4 text-center rounded-lg">
                            <p className="text-sm text-neu-text-secondary">Current</p>
                            <p className="text-lg font-bold text-green-600">{formatCurrency(totals.current)}</p>
                        </div>
                        <div className="neu-inset p-4 text-center rounded-lg">
                            <p className="text-sm text-neu-text-secondary">1-30 Days</p>
                            <p className="text-lg font-bold text-yellow-600">{formatCurrency(totals.days_1_30)}</p>
                        </div>
                        <div className="neu-inset p-4 text-center rounded-lg">
                            <p className="text-sm text-neu-text-secondary">31-60 Days</p>
                            <p className="text-lg font-bold text-orange-600">{formatCurrency(totals.days_31_60)}</p>
                        </div>
                        <div className="neu-inset p-4 text-center rounded-lg">
                            <p className="text-sm text-neu-text-secondary">61-90 Days</p>
                            <p className="text-lg font-bold text-red-600">{formatCurrency(totals.days_61_90)}</p>
                        </div>
                        <div className="neu-inset p-4 text-center rounded-lg">
                            <p className="text-sm text-neu-text-secondary">Over 90 Days</p>
                            <p className="text-lg font-bold text-red-800">{formatCurrency(totals.days_over_90)}</p>
                        </div>
                    </div>

                    <div className="neu-inset p-4 mb-6 rounded-lg">
                        <h3 className="text-xl font-bold text-center">
                            Total Outstanding: {formatCurrency(grandTotal)}
                        </h3>
                    </div>

                    {/* Detailed breakdown */}
                    {renderAgeSection("Current (Not Yet Due)", agedData.current, "bg-green-100")}
                    {renderAgeSection("1-30 Days Overdue", agedData.days_1_30, "bg-yellow-100")}
                    {renderAgeSection("31-60 Days Overdue", agedData.days_31_60, "bg-orange-100")}
                    {renderAgeSection("61-90 Days Overdue", agedData.days_61_90, "bg-red-100")}
                    {renderAgeSection("Over 90 Days Overdue", agedData.days_over_90, "bg-red-200")}
                </CardContent>
            </Card>
        </div>
    );
}