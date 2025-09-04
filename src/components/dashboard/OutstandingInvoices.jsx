
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format, formatDistanceToNow } from 'date-fns';
import { AlertTriangle } from 'lucide-react';

export default function OutstandingInvoices({ invoices = [] }) {
    const [outstandingInvoices, setOutstandingInvoices] = useState([]);

    useEffect(() => {
        processOutstandingInvoices();
    }, [invoices]);

    const processOutstandingInvoices = () => {
        // DEFENSIVE PROGRAMMING: Ensure invoices is an array
        const safeInvoices = Array.isArray(invoices) ? invoices : [];
        
        const outstanding = safeInvoices
            .filter(invoice => {
                // Safe status check: Ensure invoice object and its status property exist
                return invoice && invoice.status && 
                       invoice.status !== 'paid' && 
                       invoice.status !== 'cancelled' && 
                       invoice.status !== 'draft';
            })
            .map(invoice => {
                try {
                    // Safe date parsing: Use a try-catch block for new Date()
                    const dueDate = new Date(invoice.due_date);
                    const today = new Date();
                    const isOverdue = dueDate < today;
                    // Calculate days overdue only if truly overdue
                    const daysOverdue = isOverdue ? Math.floor((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)) : 0;

                    // CRITICAL FIX: Use balance_due for consistency
                    const amount = invoice.balance_due !== null && invoice.balance_due !== undefined 
                        ? invoice.balance_due 
                        : (parseFloat(invoice.total_amount) || 0) - (parseFloat(invoice.paid_amount) || 0);

                    return {
                        ...invoice,
                        isOverdue,
                        daysOverdue,
                        amount: Math.max(0, amount) // Ensure no negative amounts
                    };
                } catch (error) {
                    console.warn('Error processing invoice date or amount:', error, 'for invoice:', invoice);
                    return {
                        ...invoice,
                        isOverdue: false,
                        daysOverdue: 0,
                        // Fallback amount in case of parsing error, using the original logic
                        amount: parseFloat(invoice.total_amount) || 0 
                    };
                }
            })
            .filter(invoice => invoice.amount > 0) // Only show invoices with outstanding amounts
            .sort((a, b) => b.daysOverdue - a.daysOverdue) // Sort by daysOverdue in descending order
            .slice(0, 10); // Show top 10

        setOutstandingInvoices(outstanding);
    };

    return (
        <div className="neu-card h-full">
            <CardHeader className="p-6 pb-4">
                <CardTitle className="text-lg font-bold text-neu-text-primary flex items-center gap-3">
                    <div className="w-8 h-8 neu-button rounded-2xl flex items-center justify-center">
                        <AlertTriangle className="w-4 h-4 text-orange-500" />
                    </div>
                    Outstanding Invoices
                </CardTitle>
                <CardDescription className="text-neu-text-secondary">Top overdue invoices needing your attention.</CardDescription>
            </CardHeader>
            <CardContent className="p-6">
                {outstandingInvoices.length > 0 ? (
                    <div className="neu-inset rounded-2xl p-4">
                        <Table>
                            <TableHeader>
                                <TableRow className="border-none hover:bg-transparent">
                                    <TableHead className="text-neu-text-secondary font-medium">Customer</TableHead>
                                    <TableHead className="text-neu-text-secondary font-medium">Amount</TableHead>
                                    <TableHead className="text-neu-text-secondary font-medium">Due</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {outstandingInvoices.map(invoice => (
                                    <TableRow key={invoice.id} className="border-none hover:bg-gray-50/50">
                                        <TableCell className="text-neu-text-primary font-medium">
                                            {invoice.client_name}
                                        </TableCell>
                                        <TableCell className="text-neu-text-primary font-medium">
                                            KES {invoice.amount?.toLocaleString()}
                                        </TableCell>
                                        <TableCell>
                                            <div className="neu-inset px-3 py-1 rounded-full text-xs text-red-600 font-medium w-fit">
                                                {invoice.due_date ? formatDistanceToNow(new Date(invoice.due_date), { addSuffix: true }) : 'N/A'}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                ) : (
                    <div className="text-center text-neu-text-secondary py-8 neu-inset rounded-2xl">
                        <p>No outstanding invoices. Great job!</p>
                    </div>
                )}
            </CardContent>
        </div>
    );
}
