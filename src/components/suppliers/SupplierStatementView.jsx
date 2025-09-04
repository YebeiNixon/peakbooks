import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format } from 'date-fns';
import { Download, FileText } from 'lucide-react';

export default function SupplierStatementView({ supplier, expenses, onClose }) {
    const [supplierExpenses, setSupplierExpenses] = useState([]);

    useEffect(() => {
        if (supplier && expenses) {
            // Filter and sort expenses by supplier - oldest first
            const filtered = expenses
                .filter(exp => exp.supplier_id === supplier.id)
                .sort((a, b) => new Date(a.expense_date) - new Date(b.expense_date)); // Oldest first
            setSupplierExpenses(filtered);
        }
    }, [supplier, expenses]);

    const getTotalBalance = () => {
        return supplierExpenses
            .filter(exp => exp.status !== 'paid')
            .reduce((sum, exp) => sum + (parseFloat(exp.amount) || 0), 0);
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'paid':
                return <Badge className="bg-green-100 text-green-800">Paid</Badge>;
            case 'partially_paid':
                return <Badge className="bg-yellow-100 text-yellow-800">Partially Paid</Badge>;
            case 'unpaid':
                return <Badge className="bg-red-100 text-red-800">Unpaid</Badge>;
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    if (!supplier) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <Card className="neu-card max-w-4xl w-full max-h-[90vh] overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle className="text-xl text-neu-text-primary">
                            Supplier Statement - {supplier.supplier_name}
                        </CardTitle>
                        <p className="text-neu-text-secondary">
                            Outstanding Balance: KES {getTotalBalance().toLocaleString()}
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" className="neu-button">
                            <Download className="w-4 h-4 mr-2" />
                            Export PDF
                        </Button>
                        <Button variant="outline" onClick={onClose} className="neu-button">
                            Close
                        </Button>
                    </div>
                </CardHeader>
                
                <CardContent className="overflow-y-auto">
                    <div className="neu-inset rounded-2xl p-4">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Reference/Invoice #</TableHead>
                                    <TableHead>Description</TableHead>
                                    <TableHead>Amount</TableHead>
                                    <TableHead>Date Paid</TableHead>
                                    <TableHead>Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {supplierExpenses.map((expense) => (
                                    <TableRow key={expense.id}>
                                        <TableCell>
                                            {format(new Date(expense.expense_date), 'MMM dd, yyyy')}
                                        </TableCell>
                                        <TableCell>
                                            {expense.invoice_number || expense.reference_number || '-'}
                                        </TableCell>
                                        <TableCell>{expense.description}</TableCell>
                                        <TableCell className="font-medium">
                                            KES {parseFloat(expense.amount).toLocaleString()}
                                        </TableCell>
                                        <TableCell>
                                            {expense.date_paid 
                                                ? format(new Date(expense.date_paid), 'MMM dd, yyyy')
                                                : '-'
                                            }
                                        </TableCell>
                                        <TableCell>
                                            {getStatusBadge(expense.status)}
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {supplierExpenses.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan="6" className="text-center py-8 text-neu-text-secondary">
                                            No transactions found for this supplier.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}