
import React, { useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { X, Download, Printer } from 'lucide-react';
import { format, isWithinInterval } from 'date-fns';

export default function CustomerStatementView({ customer, invoices = [], transactions = [], open, onClose }) {
    const statementData = useMemo(() => {
        if (!customer) return null;
        
        console.log('=== CUSTOMER STATEMENT DEBUG ===');
        console.log('Customer:', customer.customer_name);
        console.log('Invoices for customer:', invoices.length);
        console.log('Transactions for customer:', transactions.length);
        
        // Get current date range (this year)
        const startDate = new Date(new Date().getFullYear(), 0, 1);
        const endDate = new Date();
        
        // CRITICAL FIX: Get customer invoices and calculate running balance properly
        // CRITICAL FIX: Guard against undefined arrays before filtering
        const customerInvoices = (invoices || []).filter(inv => inv.customer_id === customer.id);
        const customerTransactions = (transactions || []).filter(t => t.client_id === customer.id);
        
        console.log('Filtered customer invoices:', customerInvoices.length);
        console.log('Filtered customer transactions:', customerTransactions.length);
        
        // Combine and sort all activities
        const activities = [];
        
        // Add invoices as charges
        customerInvoices.forEach(inv => {
            activities.push({
                date: inv.invoice_date,
                type: 'invoice',
                description: `Invoice #${inv.invoice_number}`,
                debit: parseFloat(inv.total_amount) || 0,
                credit: 0,
                reference: inv.invoice_number,
                invoice_id: inv.id
            });
        });
        
        // Add transactions as payments
        customerTransactions.forEach(txn => {
            activities.push({
                date: txn.transaction_date,
                type: 'payment',
                description: `Payment - ${txn.description || txn.reference_number}`,
                debit: 0,
                credit: parseFloat(txn.total_amount) || 0,
                reference: txn.reference_number
            });
        });
        
        // Sort by date
        activities.sort((a, b) => new Date(a.date) - new Date(b.date));
        
        // Calculate running balance and totals
        let runningBalance = 0;
        let totalCharges = 0;
        let totalPayments = 0;
        
        const processedActivities = activities.map(activity => {
            runningBalance += activity.debit - activity.credit;
            totalCharges += activity.debit;
            totalPayments += activity.credit;
            
            return {
                ...activity,
                balance: runningBalance
            };
        });
        
        console.log('Statement calculations:', {
            totalCharges,
            totalPayments,
            finalBalance: runningBalance
        });
        
        return {
            openingBalance: 0,
            activities: processedActivities,
            totalCharges,
            totalPayments,
            closingBalance: runningBalance
        };
    }, [customer, invoices, transactions]);
    
    if (!customer || !statementData) return null;

    const formatCurrency = (amount) => {
        if (typeof amount !== 'number' || isNaN(amount)) return 'KES 0';
        return `KES ${Math.abs(amount).toLocaleString(undefined, { 
            minimumFractionDigits: 0, 
            maximumFractionDigits: 0 
        })}`;
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader className="flex flex-row items-center justify-between">
                    <DialogTitle>Customer Statement</DialogTitle>
                    <div className="flex gap-2">
                        <Button variant="outline" size="sm">
                            <Download className="w-4 h-4 mr-2" />
                            Download
                        </Button>
                        <Button variant="outline" size="sm">
                            <Printer className="w-4 h-4 mr-2" />
                            Print
                        </Button>
                        <Button variant="ghost" size="icon" onClick={onClose}>
                            <X className="w-4 h-4" />
                        </Button>
                    </div>
                </DialogHeader>

                <div className="space-y-6">
                    {/* Customer Details */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">Customer Details</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-1">
                                <p><strong>Name:</strong> {customer.customer_name}</p>
                                <p><strong>Email:</strong> {customer.contact_email}</p>
                                <p><strong>Statement Period:</strong> {format(new Date(new Date().getFullYear(), 0, 1), 'dd/MM/yyyy')} to {format(new Date(), 'dd/MM/yyyy')}</p>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Statement Summary */}
                    <div className="grid grid-cols-4 gap-4">
                        <Card>
                            <CardContent className="p-4 text-center">
                                <div className="text-sm text-gray-500">Opening Balance</div>
                                <div className="text-lg font-bold">{formatCurrency(statementData.openingBalance)}</div>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardContent className="p-4 text-center">
                                <div className="text-sm text-gray-500">Total Charges</div>
                                <div className="text-lg font-bold text-red-600">{formatCurrency(statementData.totalCharges)}</div>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardContent className="p-4 text-center">
                                <div className="text-sm text-gray-500">Total Payments</div>
                                <div className="text-lg font-bold text-green-600">{formatCurrency(statementData.totalPayments)}</div>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardContent className="p-4 text-center">
                                <div className="text-sm text-gray-500">Closing Balance</div>
                                <div className={`text-lg font-bold ${statementData.closingBalance >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                                    {statementData.closingBalance >= 0 
                                        ? formatCurrency(statementData.closingBalance)
                                        : `${formatCurrency(statementData.closingBalance)} (Credit)`
                                    }
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Statement Details */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Statement Details</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Date</TableHead>
                                        <TableHead>Description</TableHead>
                                        <TableHead>Reference</TableHead>
                                        <TableHead className="text-right">Debit</TableHead>
                                        <TableHead className="text-right">Credit</TableHead>
                                        <TableHead className="text-right">Balance</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {statementData.activities.length > 0 ? statementData.activities.map((activity, index) => (
                                        <TableRow key={index}>
                                            <TableCell>{format(new Date(activity.date), 'dd/MM/yyyy')}</TableCell>
                                            <TableCell>{activity.description}</TableCell>
                                            <TableCell>
                                                <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                                                    {activity.reference}
                                                </code>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {activity.debit > 0 ? formatCurrency(activity.debit) : '-'}
                                            </TableCell>
                                            <TableCell className="text-right text-green-600">
                                                {activity.credit > 0 ? formatCurrency(activity.credit) : '-'}
                                            </TableCell>
                                            <TableCell className={`text-right font-medium ${activity.balance >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                                                {activity.balance >= 0 
                                                    ? formatCurrency(activity.balance)
                                                    : `${formatCurrency(activity.balance)} (Credit)`
                                                }
                                            </TableCell>
                                        </TableRow>
                                    )) : (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                                                No transactions found for this customer
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>
            </DialogContent>
        </Dialog>
    );
}
