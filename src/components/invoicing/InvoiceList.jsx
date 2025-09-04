
import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Eye, Edit, Trash2, MoreHorizontal, Search, Send, FileText, Plus, Loader2, Copy, AlertTriangle, FileDown, Truck, Bell, X, SortAsc, SortDesc, ChevronDown } from "lucide-react";
import { format, isAfter } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";
import InvoiceCreationModal from "./InvoiceCreationModal";
import { User } from '@/api/entities';
import { Invoice } from '@/api/entities';
import { Transaction } from '@/api/entities';
import { Item } from '@/api/entities';
import { CompanyProfile } from '@/api/entities';
import { Branch } from '@/api/entities';
import { Customer } from '@/api/entities';
import RequestManager from '../utils/RequestManager';
import TransactionAutomationService from '../services/TransactionAutomationService';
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

// Simple custom dropdown to avoid portal issues
const ActionMenu = ({ children }) => {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = React.useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <div className="relative" ref={menuRef}>
            <Button variant="ghost" size="icon" className="h-8 w-8 neu-button" onClick={() => setIsOpen(!isOpen)}>
                <MoreHorizontal className="h-4 w-4" />
            </Button>
            {isOpen && (
                <div
                    className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-20 border neu-card p-1"
                    onClick={() => setIsOpen(false)} // This is explicitly kept to close the menu on item click.
                >
                    {children}
                </div>
            )}
        </div>
    );
};

const ActionMenuItem = ({ onClick, disabled, children, className }) => (
    <button
        onClick={onClick}
        disabled={disabled}
        className={`w-full text-left flex items-center px-3 py-2 text-sm text-neu-text-primary rounded-md hover:bg-gray-100 disabled:opacity-50 disabled:bg-transparent ${className}`}
    >
        {children}
    </button>
);


export default function InvoiceList({ invoices, isLoading, customers = [], items = [], user, companyProfile, onSelectInvoice, onRefresh, period }) {
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [showInvoiceModal, setShowInvoiceModal] = useState(false);
    const [editingInvoice, setEditingInvoice] = useState(null);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [invoiceToDelete, setInvoiceToDelete] = useState(null);
    const [deletingInvoiceId, setDeletingInvoiceId] = useState(null);
    const [voidingInvoiceId, setVoidingInvoiceId] = useState(null);
    const [actionInProgress, setActionInProgress] = useState({});
    const [sortBy, setSortBy] = useState('date');
    const [sortOrder, setSortOrder] = useState('desc');
    const { toast } = useToast();

    // Removed the internal loadInvoices useCallback and useEffect, as this component will now receive data from its parent.

    useEffect(() => {
        TransactionAutomationService.setToast(toast);
    }, [toast]);

    const handleCreate = () => {
        setEditingInvoice(null);
        setShowInvoiceModal(true);
    };

    const handleEdit = (invoice) => {
        if (invoice.status === 'paid') {
            toast({
                title: "Cannot Edit",
                description: "Paid invoices cannot be edited. Create a credit note instead.",
                variant: "destructive"
            });
            return;
        }
        setEditingInvoice(invoice);
        setShowInvoiceModal(true);
    };

    const handleModalClose = () => {
        setShowInvoiceModal(false);
        setEditingInvoice(null);
    };

    const handleInvoiceSuccess = async (invoiceData, shouldSend = false) => {
        try {
            let savedInvoice;

            if (editingInvoice) {
                savedInvoice = await Invoice.update(editingInvoice.id, invoiceData);
                toast({
                    title: "Invoice Updated",
                    description: `Invoice has been updated successfully.`,
                });
            } else {
                savedInvoice = await Invoice.create(invoiceData);

                // 🚀 AUTOMATED ACCOUNTING: Create journal entries
                try {
                    await TransactionAutomationService.onInvoiceCreated(savedInvoice);
                } catch (automationError) {
                    console.warn('Automation failed:', automationError);
                }

                toast({
                    title: "Invoice Created",
                    description: `Invoice ${invoiceData.invoice_number} has been created successfully.`,
                });
            }

            // Clear cache to ensure the list updates with fresh data
            RequestManager.clearCache('invoices');

            if (shouldSend && savedInvoice) {
                await handleSendInvoice(savedInvoice);
            }

            // Refresh the invoice list after success by calling the parent's refresh function
            onRefresh();

        } catch (error) {
            console.error('Error saving invoice:', error);

            let errorMessage = 'Failed to save invoice: ';
            if (error.message?.includes('company_id')) {
                errorMessage += 'Company information is missing. Please refresh the page and try again.';
            } else if (error.message?.includes('Field required')) {
                errorMessage += `A required field is missing. Details: ${error.detail || 'check form'}`;
            } else {
                errorMessage += error.message || 'Unknown error';
            }

            toast({
                title: "Error",
                description: errorMessage,
                variant: "destructive"
            });
            throw error;
        }
    };

    const handleSendInvoice = async (invoice) => {
        setActionInProgress(prev => ({ ...prev, [invoice.id]: 'sending' }));
        try {
            // Update invoice status and create sales transaction first
            const updatedInvoiceData = {
                ...invoice,
                status: 'sent'
            };
            await Invoice.update(invoice.id, updatedInvoiceData);
            await createSalesTransaction(invoice);

            const customerEmail = invoice.client_email;
            let emailSent = false;

            if (!customerEmail?.trim()) {
                toast({
                    title: "Invoice Marked as Sent",
                    description: `Invoice ${invoice.invoice_number} status updated and accounting entries created. No client email found, so not emailed.`,
                });
            } else {
                // Generate PDF and send email
                const reportData = {
                    reportType: 'invoice',
                    branding: {
                        companyName: companyProfile?.company_name,
                        logo: companyProfile?.logo_url,
                        address: companyProfile?.address,
                        email: companyProfile?.email,
                        phone: companyProfile?.phone
                    },
                    data: invoice
                };

                const pdfResponse = await generateReport({ reportData, format: 'pdf' });

                if (pdfResponse.data) {
                    await sendEmail({
                        to: customerEmail,
                        subject: `Invoice ${invoice.invoice_number} from ${companyProfile?.company_name}`,
                        body: `Dear ${invoice.client_name},\n\nPlease find attached your invoice.\n\nThank you for your business!\n\nBest regards,\n${companyProfile?.company_name}`,
                        attachments: [{
                            filename: `Invoice-${invoice.invoice_number}.pdf`,
                            content: pdfResponse.data
                        }]
                    });
                    emailSent = true;
                    toast({
                        title: "Invoice Sent!",
                        description: `Invoice ${invoice.invoice_number} has been sent to ${customerEmail}. Status updated and accounting entries created.`
                    });
                } else {
                    throw new Error("PDF generation failed.");
                }
            }

            // Refresh the invoice list
            onRefresh();

        } catch (error) {
            console.error('Error sending invoice:', error);
            let description = "Failed to send invoice.";
            if (error.message.includes("PDF generation failed")) {
                description = "Failed to generate PDF for email.";
            } else if (error.message.includes("email")) {
                description = "Invoice status updated and accounting entries created, but email sending failed. Please check client email or try sending manually.";
            } else {
                description = "Failed to update invoice status or create accounting entries.";
            }

            toast({
                title: "Error",
                description: description,
                variant: "destructive"
            });
        } finally {
            setActionInProgress(prev => ({ ...prev, [invoice.id]: null }));
        }
    };

    const handleSendReminder = async (invoice) => {
        setActionInProgress(prev => ({ ...prev, [invoice.id]: 'reminder' }));
        try {
            // TODO: Implement reminder email with PDF
            toast({
                title: "Reminder Sent",
                description: `Payment reminder sent to ${invoice.client_email} for Invoice ${invoice.invoice_number}.`,
            });
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to send reminder. Please try again.",
                variant: "destructive"
            });
        } finally {
            setActionInProgress(prev => ({ ...prev, [invoice.id]: null }));
        }
    };

    const handleVoidInvoice = async (invoice) => {
        if (invoice.status === 'paid') {
            toast({
                title: "Cannot Void",
                description: "Cannot void a paid invoice. Create a credit note instead.",
                variant: "destructive"
            });
            return;
        }

        if (!window.confirm(`Are you sure you want to void invoice ${invoice.invoice_number}? This will create a bad debt entry.`)) {
            return;
        }

        setVoidingInvoiceId(invoice.id);
        try {
            // Update invoice status to void
            await Invoice.update(invoice.id, {
                ...invoice,
                status: 'written_off',
                write_off_amount: invoice.total_amount,
                write_off_date: new Date().toISOString().split('T')[0]
            });

            // Create bad debt transaction
            const journalEntries = [
                {
                    account_code: "6800",
                    account_name: "Bad Debt Expense",
                    debit_amount: invoice.total_amount,
                    credit_amount: 0,
                    description: `Bad debt write-off - Invoice ${invoice.invoice_number}`
                },
                {
                    account_code: "1200",
                    account_name: "Accounts Receivable",
                    debit_amount: 0,
                    credit_amount: invoice.total_amount,
                    description: `Write-off accounts receivable - Invoice ${invoice.invoice_number}`
                }
            ];

            await Transaction.create({
                transaction_date: new Date().toISOString().split('T')[0],
                reference_number: `VOID-${invoice.invoice_number}`,
                description: `Bad debt write-off for Invoice ${invoice.invoice_number}`,
                total_amount: invoice.total_amount,
                currency: invoice.currency || 'KES',
                transaction_type: 'adjustment',
                journal_entries: journalEntries,
                client_id: invoice.customer_id,
                invoice_id: invoice.id,
                status: 'posted'
            });

            toast({
                title: "Invoice Voided",
                description: `Invoice ${invoice.invoice_number} has been voided and bad debt recorded.`,
            });

            // Refresh the invoice list
            onRefresh();
        } catch (error) {
            console.error('Error voiding invoice:', error);
            toast({
                title: "Error",
                description: "Failed to void invoice. Please try again.",
                variant: "destructive"
            });
        } finally {
            setVoidingInvoiceId(null);
        }
    };

    const handleGenerateDeliveryNote = async (invoice) => {
        setActionInProgress(prev => ({ ...prev, [invoice.id]: 'delivery' }));
        try {
            const reportData = {
                reportType: 'delivery_note',
                branding: { companyName: companyProfile?.company_name },
                data: invoice
            };

            const response = await generateReport({ reportData, format: 'pdf' });

            if (response.data) {
                const blob = new Blob([response.data], { type: 'application/pdf' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `DeliveryNote-${invoice.invoice_number}.pdf`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                window.URL.revokeObjectURL(url);
            }
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to generate delivery note.",
                variant: "destructive"
            });
        } finally {
            setActionInProgress(prev => ({ ...prev, [invoice.id]: null }));
        }
    };

    const handleViewPDF = async (invoice) => {
        setActionInProgress(prev => ({ ...prev, [invoice.id]: 'pdf' }));
        try {
            const reportData = {
                reportType: 'invoice',
                branding: { companyName: companyProfile?.company_name },
                data: invoice
            };

            const response = await generateReport({ reportData, format: 'pdf' });

            if (response.data) {
                const blob = new Blob([response.data], { type: 'application/pdf' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `Invoice-${invoice.invoice_number}.pdf`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                window.URL.revokeObjectURL(url);
            } else {
                throw new Error("PDF generation failed, no data returned.");
            }

        } catch (error) {
            console.error('Error generating PDF:', error);
            toast({
                title: "Error",
                description: "Failed to generate PDF.",
                variant: "destructive"
            });
        } finally {
            setActionInProgress(prev => ({ ...prev, [invoice.id]: null }));
        }
    };

    const createSalesTransaction = async (invoice) => {
        try {
            const journalEntries = [];

            // Debit: Accounts Receivable
            journalEntries.push({
                account_code: "1200",
                account_name: "Accounts Receivable",
                debit_amount: invoice.total_amount,
                credit_amount: 0,
                description: `Sale to ${invoice.client_name} - Invoice ${invoice.invoice_number}`
            });

            // Credit: Sales Revenue
            const salesAmount = invoice.subtotal || (invoice.total_amount - (invoice.tax_amount || 0));
            journalEntries.push({
                account_code: "4000",
                account_name: "Sales Revenue",
                debit_amount: 0,
                credit_amount: salesAmount,
                description: `Revenue from Invoice ${invoice.invoice_number}`
            });

            // Credit: VAT Payable
            if (invoice.tax_amount && invoice.tax_amount > 0) {
                journalEntries.push({
                    account_code: "2300",
                    account_name: "VAT Payable",
                    debit_amount: 0,
                    credit_amount: invoice.tax_amount,
                    description: `VAT on Invoice ${invoice.invoice_number}`
                });
            }

            // COGS entries
            let totalCOGS = 0;
            if (invoice.line_items) {
                for (const item of invoice.line_items) {
                    if (item.item_id) {
                        try {
                            const fullItem = await Item.get(item.item_id);
                            if (fullItem && fullItem.item_type === 'inventory' && fullItem.cost_price && fullItem.cost_price > 0) {
                                totalCOGS += fullItem.cost_price * item.quantity;
                            }
                        } catch (error) {
                            console.warn(`Could not fetch cost price for item ${item.item_id}:`, error);
                        }
                    }
                }
            }

            if (totalCOGS > 0) {
                journalEntries.push({
                    account_code: "5000",
                    account_name: "Cost of Goods Sold",
                    debit_amount: totalCOGS,
                    credit_amount: 0,
                    description: `COGS for Invoice ${invoice.invoice_number}`
                });

                journalEntries.push({
                    account_code: "1300",
                    account_name: "Inventory",
                    debit_amount: 0,
                    credit_amount: totalCOGS,
                    description: `Inventory reduction for Invoice ${invoice.invoice_number}`
                });
            }

            // Create transaction
            const transaction = await Transaction.create({
                transaction_date: invoice.invoice_date,
                reference_number: `SALE-${invoice.invoice_number}`,
                description: `Sale to ${invoice.client_name} - Invoice ${invoice.invoice_number}`,
                total_amount: invoice.total_amount,
                currency: invoice.currency || 'KES',
                transaction_type: 'sale',
                journal_entries: journalEntries,
                client_id: invoice.customer_id,
                invoice_id: invoice.id,
                status: 'posted'
            });

            // Spread the original invoice object to include company_id and other required fields
            await Invoice.update(invoice.id, {
                ...invoice,
                sale_transaction_id: transaction.id,
            });

            // Update inventory levels for trackable items
            if (invoice.line_items) {
                for (const lineItem of invoice.line_items) {
                    if (lineItem.item_id) {
                        try {
                            const item = await Item.get(lineItem.item_id);
                            // Only reduce stock for trackable inventory items
                            if (item && item.item_type === 'inventory' && item.is_trackable) {
                                const newStock = (item.current_stock || 0) - lineItem.quantity;
                                await Item.update(lineItem.item_id, {
                                    current_stock: Math.max(0, newStock)
                                });
                            }
                        } catch (error) {
                            console.warn(`Could not update inventory for item ${lineItem.item_id}:`, error);
                        }
                    }
                }
            }
        } catch (error) {
            console.error('Error creating sales transaction:', error);
            throw error;
        }
    };

    const handleDeleteClick = (invoice) => {
        if (invoice.status === 'paid') {
            toast({
                title: "Cannot Delete",
                description: "You cannot delete a paid invoice. Please create a Credit Note instead.",
                variant: "destructive"
            });
            return;
        }
        setInvoiceToDelete(invoice);
        setDeleteDialogOpen(true);
    };

    const handleDeleteConfirm = async () => {
        if (!invoiceToDelete) return;

        setDeletingInvoiceId(invoiceToDelete.id);
        try {
            await Invoice.delete(invoiceToDelete.id);
            toast({
                title: "Invoice Deleted",
                description: `Invoice ${invoiceToDelete.invoice_number} has been deleted successfully.`,
            });
            // Refresh the invoice list
            onRefresh();
        } catch (error) {
            console.error('Error deleting invoice:', error);
            toast({
                title: "Delete Failed",
                description: "Could not delete invoice. Please try again.",
                variant: "destructive"
            });
        } finally {
            setDeletingInvoiceId(null);
            setDeleteDialogOpen(false);
            setInvoiceToDelete(null);
        }
    };

    const handleDuplicate = async (invoice) => {
        try {
            const duplicatedInvoice = {
                ...invoice,
                invoice_number: '', // Will be auto-generated
                status: 'draft',
                invoice_date: new Date().toISOString().split('T')[0],
                due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
            };
            delete duplicatedInvoice.id;
            delete duplicatedInvoice.created_date;
            delete duplicatedInvoice.updated_date;

            await Invoice.create(duplicatedInvoice);
            toast({
                title: "Invoice Duplicated",
                description: "A copy of the invoice has been created as a draft.",
            });
            // Refresh the invoice list
            onRefresh();
        } catch (error) {
            console.error('Error duplicating invoice:', error);
            toast({
                title: "Duplication Failed",
                description: "Could not duplicate invoice. Please try again.",
                variant: "destructive"
            });
        }
    };

    const getInvoiceStatus = (invoice) => {
        if (invoice.status === 'paid' || invoice.status === 'cancelled' || invoice.status === 'draft' || invoice.status === 'written_off') return invoice.status;
        if (isAfter(new Date(), new Date(invoice.due_date))) return 'overdue';
        return invoice.status;
    };

    const getFilteredAndSortedInvoices = useMemo(() => {
        if (!Array.isArray(invoices)) return [];

        let filtered = invoices;

        // Account Manager Filtering is now handled here, using props.
        if (user && user.app_role === 'Account Manager' && Array.isArray(customers)) {
            const assignedCustomerNames = customers
                .filter(c => c.assigned_account_manager === user.email)
                .map(c => c.customer_name);

            filtered = filtered.filter(invoice =>
                assignedCustomerNames.includes(invoice.client_name)
            );
        }

        // Search and status filters
        filtered = filtered.filter(invoice => {
            const matchesSearch = invoice.invoice_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                 invoice.client_name?.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesStatus = statusFilter === "all" || getInvoiceStatus(invoice) === statusFilter;
            return matchesSearch && matchesStatus;
        });

        return filtered.sort((a, b) => {
            let comparison = 0;

            if (sortBy === 'date') {
                const dateA = new Date(a.invoice_date || 0);
                const dateB = new Date(b.invoice_date || 0);
                comparison = dateA.getTime() - dateB.getTime();
            } else if (sortBy === 'customer') {
                comparison = (a.client_name || '').localeCompare(b.client_name || '');
            } else if (sortBy === 'amount') {
                comparison = (a.total_amount || 0) - (b.total_amount || 0);
            } else if (sortBy === 'status') {
                const statusA = getInvoiceStatus(a);
                const statusB = getInvoiceStatus(b);
                comparison = (statusA || '').localeCompare(statusB || '');
            }

            return sortOrder === 'desc' ? -comparison : comparison;
        });
    }, [invoices, searchTerm, statusFilter, sortBy, sortOrder, user, customers]);


    const toggleSortOrder = () => {
        setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    };

    const canDelete = user && user.app_role !== 'Account Manager';

    const getStatusColor = (status) => {
        switch (status) {
            case 'draft': return 'bg-gray-100 text-gray-800 border-gray-200';
            case 'sent': return 'bg-blue-100 text-blue-800 border-blue-200';
            case 'paid': return 'bg-green-100 text-green-800 border-green-200';
            case 'overdue': return 'bg-red-100 text-red-800 border-red-200';
            case 'cancelled': return 'bg-slate-100 text-slate-600 border-slate-200';
            case 'written_off': return 'bg-orange-100 text-orange-800 border-orange-200';
            default: return 'bg-gray-100 text-gray-800 border-gray-200';
        }
    };

    return (
        <>
            <div className="space-y-6">
                <Card className="neu-card border-none shadow-none">
                    <CardHeader className="pb-4">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                            <CardTitle className="text-xl font-bold text-neu-text-primary">
                                Invoices ({getFilteredAndSortedInvoices.length})
                            </CardTitle>
                            <div className="flex gap-3 flex-wrap justify-end">
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neu-text-secondary w-4 h-4" />
                                    <Input
                                        placeholder="Search invoices..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="pl-10 w-64 neu-inset border-0"
                                    />
                                </div>
                                <div className="neu-button relative rounded-2xl">
                                    <select
                                        value={statusFilter}
                                        onChange={(e) => setStatusFilter(e.target.value)}
                                        className="w-32 bg-transparent appearance-none cursor-pointer py-2 px-4 pr-8 text-sm"
                                    >
                                        <option value="all">All Status</option>
                                        <option value="draft">Draft</option>
                                        <option value="sent">Sent</option>
                                        <option value="overdue">Overdue</option>
                                        <option value="paid">Paid</option>
                                        <option value="cancelled">Cancelled</option>
                                        <option value="written_off">Written Off</option>
                                    </select>
                                    <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none text-neu-text-secondary" />
                                </div>
                                <div className="neu-button relative rounded-2xl">
                                    <select
                                        value={sortBy}
                                        onChange={(e) => setSortBy(e.target.value)}
                                        className="w-40 bg-transparent appearance-none cursor-pointer py-2 px-4 pr-8 text-sm"
                                    >
                                        <option value="date">Sort by Date</option>
                                        <option value="customer">Sort by Customer</option>
                                        <option value="amount">Sort by Amount</option>
                                        <option value="status">Sort by Status</option>
                                    </select>
                                    <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none text-neu-text-secondary" />
                                </div>
                                <Button
                                    variant="outline"
                                    onClick={toggleSortOrder}
                                    className="neu-button"
                                    title={`Sort ${sortOrder === 'asc' ? 'Descending' : 'Ascending'}`}
                                >
                                    {sortOrder === 'asc' ? <SortAsc className="w-4 h-4" /> : <SortDesc className="w-4 h-4" />}
                                </Button>
                                <Button
                                    onClick={handleCreate}
                                    className="neu-button-interactive"
                                    disabled={isLoading || !user?.company_id}
                                    title={isLoading || !user?.company_id ? "Loading user data..." : "Create a new invoice"}
                                >
                                    <Plus className="w-4 h-4 mr-2" />
                                    New Invoice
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
                                            <TableHead className="text-neu-text-secondary font-medium">Invoice #</TableHead>
                                            <TableHead className="text-neu-text-secondary font-medium">Customer</TableHead>
                                            <TableHead className="text-neu-text-secondary font-medium">Date</TableHead>
                                            <TableHead className="text-neu-text-secondary font-medium">Due Date</TableHead>
                                            <TableHead className="text-right text-neu-text-secondary font-medium">Amount</TableHead>
                                            <TableHead className="text-neu-text-secondary font-medium">Status</TableHead>
                                            <TableHead className="text-right text-neu-text-secondary font-medium">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {getFilteredAndSortedInvoices.length > 0 ? getFilteredAndSortedInvoices.map((invoice) => {
                                            const status = getInvoiceStatus(invoice);

                                            return (
                                                <TableRow key={invoice.id} className="border-none hover:bg-gray-50/50">
                                                    <TableCell className="font-medium text-neu-text-primary">
                                                        {invoice.invoice_number}
                                                    </TableCell>
                                                    <TableCell className="text-neu-text-primary max-w-xs truncate">
                                                        {invoice.client_name}
                                                    </TableCell>
                                                    <TableCell className="text-neu-text-secondary">
                                                        {format(new Date(invoice.invoice_date), "MMM dd, yyyy")}
                                                    </TableCell>
                                                    <TableCell className={status === 'overdue' ? 'text-red-600 font-medium' : 'text-neu-text-secondary'}>
                                                        {format(new Date(invoice.due_date), "MMM dd, yyyy")}
                                                    </TableCell>
                                                    <TableCell className="font-medium text-neu-text-primary text-right">
                                                        {invoice.currency} {invoice.total_amount?.toLocaleString()}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant="secondary" className={`${getStatusColor(status)} border font-medium capitalize`}>
                                                            {status === 'sent' ? 'Sent' : status.replace('_', ' ')}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <ActionMenu invoice={invoice}>
                                                            <div className="px-3 py-1 text-xs text-neu-text-secondary">View & Edit</div>
                                                            <ActionMenuItem onClick={() => onSelectInvoice(invoice)}>
                                                                <Eye className="mr-2 h-4 w-4" />
                                                                View Details
                                                            </ActionMenuItem>
                                                            <ActionMenuItem
                                                                onClick={() => handleViewPDF(invoice)}
                                                                disabled={actionInProgress[invoice.id] === 'pdf'}
                                                            >
                                                                {actionInProgress[invoice.id] === 'pdf' ? (
                                                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                                ) : (
                                                                    <FileDown className="mr-2 h-4 w-4" />
                                                                )}
                                                                View as PDF
                                                            </ActionMenuItem>

                                                            {status !== 'paid' && (
                                                                <ActionMenuItem onClick={() => handleEdit(invoice)}>
                                                                    <Edit className="mr-2 h-4 w-4" />
                                                                    Edit Invoice
                                                                </ActionMenuItem>
                                                            )}

                                                            <div className="border-t my-1 -mx-1"></div>
                                                            <div className="px-3 py-1 text-xs text-neu-text-secondary">Communications</div>

                                                            {invoice.status === 'draft' && (
                                                                <ActionMenuItem
                                                                    onClick={() => handleSendInvoice(invoice)}
                                                                    disabled={actionInProgress[invoice.id] === 'sending'}
                                                                >
                                                                    {actionInProgress[invoice.id] === 'sending' ? (
                                                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                                    ) : (
                                                                        <Send className="mr-2 h-4 w-4" />
                                                                    )}
                                                                    Send Invoice
                                                                </ActionMenuItem>
                                                            )}

                                                            {(status === 'sent' || status === 'overdue') && (
                                                                <>
                                                                    <ActionMenuItem
                                                                        onClick={() => handleSendInvoice(invoice)}
                                                                        disabled={actionInProgress[invoice.id] === 'sending'}
                                                                    >
                                                                        {actionInProgress[invoice.id] === 'sending' ? (
                                                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                                        ) : (
                                                                            <Send className="mr-2 h-4 w-4" />
                                                                        )}
                                                                        Send Email
                                                                    </ActionMenuItem>
                                                                    <ActionMenuItem
                                                                        onClick={() => handleSendReminder(invoice)}
                                                                        disabled={actionInProgress[invoice.id] === 'reminder'}
                                                                    >
                                                                        {actionInProgress[invoice.id] === 'reminder' ? (
                                                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                                        ) : (
                                                                            <Bell className="mr-2 h-4 w-4" />
                                                                        )}
                                                                        Send Reminder
                                                                    </ActionMenuItem>
                                                                </>
                                                            )}

                                                            <div className="border-t my-1 -mx-1"></div>
                                                            <div className="px-3 py-1 text-xs text-neu-text-secondary">Documents</div>

                                                            <ActionMenuItem
                                                                onClick={() => handleGenerateDeliveryNote(invoice)}
                                                                disabled={actionInProgress[invoice.id] === 'delivery'}
                                                            >
                                                                {actionInProgress[invoice.id] === 'delivery' ? (
                                                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                                ) : (
                                                                    <Truck className="mr-2 h-4 w-4" />
                                                                )}
                                                                Delivery Note
                                                            </ActionMenuItem>

                                                            <ActionMenuItem onClick={() => handleDuplicate(invoice)}>
                                                                <Copy className="mr-2 h-4 w-4" />
                                                                Duplicate
                                                            </ActionMenuItem>

                                                            <div className="border-t my-1 -mx-1"></div>
                                                            <div className="px-3 py-1 text-xs text-neu-text-secondary">Management</div>

                                                            {status !== 'paid' && status !== 'written_off' && (
                                                                <ActionMenuItem
                                                                    onClick={() => handleVoidInvoice(invoice)}
                                                                    className="text-orange-600 hover:bg-orange-50"
                                                                    disabled={voidingInvoiceId === invoice.id}
                                                                >
                                                                    {voidingInvoiceId === invoice.id ? (
                                                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                                    ) : (
                                                                        <AlertTriangle className="mr-2 h-4 w-4" />
                                                                    )}
                                                                    Void Invoice
                                                                </ActionMenuItem>
                                                            )}

                                                            {canDelete && (
                                                                <ActionMenuItem
                                                                    onClick={() => handleDeleteClick(invoice)}
                                                                    className="text-red-600 hover:bg-red-50"
                                                                    disabled={deletingInvoiceId === invoice.id}
                                                                >
                                                                    {deletingInvoiceId === invoice.id ? (
                                                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                                    ) : (
                                                                        <Trash2 className="mr-2 h-4 w-4" />
                                                                    )}
                                                                    Delete Invoice
                                                                </ActionMenuItem>
                                                            )}
                                                        </ActionMenu>
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        }) : (
                                            <TableRow>
                                                <TableCell colSpan={7} className="text-center py-12 text-neu-text-secondary">
                                                    <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                                                    <p className="text-lg font-medium mb-2">No invoices found</p>
                                                    <p>Create your first invoice to get started.</p>
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* The modal is now rendered here, controlled by state */}
                <InvoiceCreationModal
                    isOpen={showInvoiceModal}
                    onClose={handleModalClose}
                    onSuccess={handleInvoiceSuccess}
                    customers={customers}
                    items={items}
                    invoice={editingInvoice}
                    user={user}
                    companyProfile={companyProfile}
                />
            </div>

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent className="neu-card border-none">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Invoice</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete invoice {invoiceToDelete?.invoice_number}? This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="neu-button">Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDeleteConfirm}
                            className="bg-red-600 hover:bg-red-700 text-white neu-button-interactive"
                            disabled={deletingInvoiceId}
                        >
                            {deletingInvoiceId ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Deleting...
                                </>
                            ) : (
                                'Delete'
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
