
import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuLabel, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Plus, Search, MoreHorizontal, Edit, Trash2, FileText, Send, Loader2, SortAsc, SortDesc } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/components/ui/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import RecordPaymentModal from './RecordPaymentModal';
import { Transaction } from '@/api/entities';
import { generateReport } from '@/api/functions';
import { sendEmail } from '@/api/functions';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function PaymentsTab({ 
    transactions = [], 
    invoices = [], 
    customers = [], 
    bankAccounts = [], 
    onRefresh, 
    isLoading, 
    period 
}) {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [sortBy, setSortBy] = useState('date');
    const [sortOrder, setSortOrder] = useState('desc');
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [editingPayment, setEditingPayment] = useState(null);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [paymentToDelete, setPaymentToDelete] = useState(null);
    const [actionInProgress, setActionInProgress] = useState({});
    const { toast } = useToast();

    // Filter payments (transactions with type 'receipt' or 'payment')
    const payments = useMemo(() => {
        return transactions.filter(t => 
            t.transaction_type === 'receipt' || 
            t.transaction_type === 'payment' ||
            (t.transaction_type === 'sale' && t.invoice_id) // Include invoice payments
        );
    }, [transactions]);

    const getFilteredAndSortedPayments = useMemo(() => {
        let filtered = payments.filter(payment => {
            const matchesSearch = searchTerm === '' ||
                payment.reference_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                payment.description?.toLowerCase().includes(searchTerm.toLowerCase());
            
            const matchesStatus = statusFilter === 'all' || payment.status === statusFilter;
            
            return matchesSearch && matchesStatus;
        });

        return filtered.sort((a, b) => {
            let comparison = 0;
            
            if (sortBy === 'date') {
                comparison = new Date(a.transaction_date || 0) - new Date(b.transaction_date || 0);
            } else if (sortBy === 'amount') {
                comparison = (a.total_amount || 0) - (b.total_amount || 0);
            } else if (sortBy === 'reference') {
                comparison = (a.reference_number || '').localeCompare(b.reference_number || '');
            }
            
            return sortOrder === 'desc' ? -comparison : comparison;
        });
    }, [payments, searchTerm, statusFilter, sortBy, sortOrder]);

    const toggleSortOrder = () => {
        setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    };

    const handleCreatePayment = () => {
        setEditingPayment(null);
        setShowPaymentModal(true);
    };

    const handleEditPayment = (payment) => {
        const associatedInvoice = invoices.find(inv => inv.id === payment.invoice_id);
        setEditingPayment({ ...payment, invoice: associatedInvoice });
        setShowPaymentModal(true);
    };

    const handleDeleteClick = (payment) => {
        setPaymentToDelete(payment);
        setDeleteDialogOpen(true);
    };

    const handleDeleteConfirm = async () => {
        if (!paymentToDelete) return;
        
        try {
            await Transaction.delete(paymentToDelete.id);
            toast({
                title: "Payment Deleted",
                description: `Payment ${paymentToDelete.reference_number} has been deleted.`,
            });
            onRefresh();
        } catch (error) {
            console.error('Error deleting payment:', error);
            toast({
                title: "Delete Failed",
                description: "Could not delete payment. Please try again.",
                variant: "destructive"
            });
        } finally {
            setDeleteDialogOpen(false);
            setPaymentToDelete(null);
        }
    };

    const handleGenerateReceipt = async (payment) => {
        setActionInProgress(prev => ({ ...prev, [payment.id]: 'generating_pdf' }));
        try {
            const invoice = invoices.find(inv => inv.id === payment.invoice_id);
            const customer = customers.find(c => c.id === payment.customer_id);
            
            const reportData = {
                reportType: 'payment_receipt',
                data: {
                    payment,
                    invoice,
                    customer
                }
            };
            
            const response = await generateReport({ reportData, format: 'pdf' });
            
            if (response.data) {
                const blob = new Blob([response.data], { type: 'application/pdf' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `Receipt-${payment.reference_number}.pdf`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                window.URL.revokeObjectURL(url);
                
                toast({
                    title: "Receipt Generated",
                    description: "Payment receipt downloaded successfully."
                });
            }
        } catch (error) {
            console.error('Error generating receipt:', error);
            toast({
                title: "Error",
                description: "Failed to generate receipt. Please try again.",
                variant: "destructive"
            });
        } finally {
            setActionInProgress(prev => ({ ...prev, [payment.id]: null }));
        }
    };

    const handleSendReceipt = async (payment) => {
        setActionInProgress(prev => ({ ...prev, [payment.id]: 'sending_receipt' }));
        try {
            const invoice = invoices.find(inv => inv.id === payment.invoice_id);
            const customer = customers.find(c => c.id === payment.customer_id);
            
            if (!customer?.email) {
                toast({
                    title: "Error",
                    description: "Customer email not found. Cannot send receipt.",
                    variant: "destructive"
                });
                return;
            }

            // Generate PDF first
            const reportData = {
                reportType: 'payment_receipt',
                data: { payment, invoice, customer }
            };
            
            const pdfResponse = await generateReport({ reportData, format: 'pdf' });
            
            if (pdfResponse.data) {
                // Send email with PDF attachment
                await sendEmail({
                    to: customer.email,
                    subject: `Payment Receipt - ${payment.reference_number}`,
                    body: `Dear ${customer.customer_name},\n\nThank you for your payment. Please find attached your payment receipt.\n\nAmount: ${payment.currency} ${payment.total_amount?.toLocaleString()}\nReference: ${payment.reference_number}\nDate: ${format(new Date(payment.transaction_date), 'PPP')}\n\nBest regards,\nYour Finance Team`,
                    attachments: [{
                        filename: `Receipt-${payment.reference_number}.pdf`,
                        content: pdfResponse.data
                    }]
                });

                toast({
                    title: "Receipt Sent",
                    description: `Payment receipt sent to ${customer.email}`
                });
            }
        } catch (error) {
            console.error('Error sending receipt:', error);
            toast({
                title: "Error",
                description: "Failed to send receipt. Please try again.",
                variant: "destructive"
            });
        } finally {
            setActionInProgress(prev => ({ ...prev, [payment.id]: null }));
        }
    };

    const getPaymentStatus = (payment) => {
        return payment.status || 'completed';
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'completed': return 'bg-green-100 text-green-800 border-green-200';
            case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
            case 'failed': return 'bg-red-100 text-red-800 border-red-200';
            case 'cancelled': return 'bg-gray-100 text-gray-800 border-gray-200';
            default: return 'bg-gray-100 text-gray-800 border-gray-200';
        }
    };

    const handlePaymentSaved = () => {
        setShowPaymentModal(false);
        setEditingPayment(null);
        onRefresh();
    };

    return (
        <div className="space-y-6">
            <Card className="neu-card border-none shadow-none">
                <CardHeader className="pb-4">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <CardTitle className="text-xl font-bold text-neu-text-primary">
                            Payments ({getFilteredAndSortedPayments.length})
                        </CardTitle>
                        <div className="flex gap-3 flex-wrap justify-end">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neu-text-secondary w-4 h-4" />
                                <Input
                                    placeholder="Search payments..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pl-10 w-64 neu-inset border-0"
                                />
                            </div>
                            <Select value={statusFilter} onValueChange={setStatusFilter}>
                                <SelectTrigger className="w-32 neu-button border-0">
                                    <SelectValue placeholder="Status" />
                                </SelectTrigger>
                                <SelectContent className="neu-card border-none">
                                    <SelectItem value="all">All</SelectItem>
                                    <SelectItem value="completed">Completed</SelectItem>
                                    <SelectItem value="pending">Pending</SelectItem>
                                    <SelectItem value="failed">Failed</SelectItem>
                                    <SelectItem value="cancelled">Cancelled</SelectItem>
                                </SelectContent>
                            </Select>
                            <Select value={sortBy} onValueChange={setSortBy}>
                                <SelectTrigger className="w-40 neu-button border-0">
                                    <SelectValue placeholder="Sort by" />
                                </SelectTrigger>
                                <SelectContent className="neu-card border-none">
                                    <SelectItem value="date">Sort by Date</SelectItem>
                                    <SelectItem value="amount">Sort by Amount</SelectItem>
                                    <SelectItem value="reference">Sort by Reference</SelectItem>
                                </SelectContent>
                            </Select>
                            <Button
                                variant="outline"
                                onClick={toggleSortOrder}
                                className="neu-button"
                                title={`Sort ${sortOrder === 'asc' ? 'Descending' : 'Ascending'}`}
                            >
                                {sortOrder === 'asc' ? <SortAsc className="w-4 h-4" /> : <SortDesc className="w-4 h-4" />}
                            </Button>
                            <Button onClick={handleCreatePayment} className="neu-button-interactive">
                                <Plus className="w-4 h-4 mr-2" />
                                Record Payment
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="space-y-3">
                            {Array(5).fill(0).map((_, i) => (
                                <Skeleton key={i} className="h-16 w-full" />
                            ))}
                        </div>
                    ) : (
                        <div className="overflow-x-auto neu-inset rounded-2xl p-4">
                            <Table>
                                <TableHeader>
                                    <TableRow className="border-none hover:bg-transparent">
                                        <TableHead className="text-neu-text-secondary font-medium">Reference</TableHead>
                                        <TableHead className="text-neu-text-secondary font-medium">Date</TableHead>
                                        <TableHead className="text-neu-text-secondary font-medium">Description</TableHead>
                                        <TableHead className="text-right text-neu-text-secondary font-medium">Amount</TableHead>
                                        <TableHead className="text-neu-text-secondary font-medium">Status</TableHead>
                                        <TableHead className="text-right text-neu-text-secondary font-medium">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {getFilteredAndSortedPayments.length > 0 ? getFilteredAndSortedPayments.map((payment) => {
                                        const status = getPaymentStatus(payment);

                                        return (
                                            <TableRow key={payment.id} className="border-none hover:bg-gray-50/50">
                                                <TableCell className="font-medium text-neu-text-primary">
                                                    {payment.reference_number}
                                                </TableCell>
                                                <TableCell className="text-neu-text-secondary">
                                                    {format(new Date(payment.transaction_date), "MMM dd, yyyy")}
                                                </TableCell>
                                                <TableCell className="text-neu-text-primary max-w-xs truncate">
                                                    {payment.description}
                                                </TableCell>
                                                <TableCell className="font-medium text-neu-text-primary text-right">
                                                    {payment.currency} {payment.total_amount?.toLocaleString()}
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant="secondary" className={`${getStatusColor(status)} border font-medium capitalize`}>
                                                        {status}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="h-8 w-8 neu-button">
                                                                <MoreHorizontal className="h-4 w-4" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end" className="neu-card border-none w-48">
                                                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                            
                                                            <DropdownMenuItem onClick={() => handleEditPayment(payment)}>
                                                                <Edit className="mr-2 h-4 w-4" />
                                                                Edit Payment
                                                            </DropdownMenuItem>
                                                            
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuLabel>Documents</DropdownMenuLabel>
                                                            
                                                            <DropdownMenuItem 
                                                                onClick={() => handleGenerateReceipt(payment)}
                                                                disabled={actionInProgress[payment.id] === 'generating_pdf'}
                                                            >
                                                                {actionInProgress[payment.id] === 'generating_pdf' ? (
                                                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                                ) : (
                                                                    <FileText className="mr-2 h-4 w-4" />
                                                                )}
                                                                View Receipt PDF
                                                            </DropdownMenuItem>
                                                            
                                                            <DropdownMenuItem 
                                                                onClick={() => handleSendReceipt(payment)}
                                                                disabled={actionInProgress[payment.id] === 'sending_receipt'}
                                                            >
                                                                {actionInProgress[payment.id] === 'sending_receipt' ? (
                                                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                                ) : (
                                                                    <Send className="mr-2 h-4 w-4" />
                                                                )}
                                                                Send Receipt
                                                            </DropdownMenuItem>
                                                            
                                                            <DropdownMenuSeparator />
                                                            
                                                            <DropdownMenuItem
                                                                onClick={() => handleDeleteClick(payment)}
                                                                className="text-red-600 focus:text-red-700"
                                                            >
                                                                <Trash2 className="mr-2 h-4 w-4" />
                                                                Delete Payment
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    }) : (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center py-12 text-neu-text-secondary">
                                                <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                                                <p className="text-lg font-medium mb-2">No payments found</p>
                                                <p>Record your first payment to get started.</p>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Payment Modal is now always rendered, controlled by state */}
            <RecordPaymentModal
                isOpen={showPaymentModal}
                invoice={editingPayment?.invoice} 
                payment={editingPayment}
                invoices={invoices}
                customers={customers}
                bankAccounts={bankAccounts}
                onClose={() => setShowPaymentModal(false)}
                onSuccess={handlePaymentSaved}
            />

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent className="neu-card border-none">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Payment</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete payment {paymentToDelete?.reference_number}? This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="neu-button">Cancel</AlertDialogCancel>
                        <AlertDialogAction 
                            onClick={handleDeleteConfirm}
                            className="bg-red-600 hover:bg-red-700 text-white neu-button-interactive"
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
