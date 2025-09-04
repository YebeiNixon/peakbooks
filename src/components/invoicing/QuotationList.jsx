import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, Edit, Eye, Copy, FileText, Send, CheckCircle2 } from "lucide-react";
import { format, isAfter } from "date-fns";
import { useToast } from "@/components/ui/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import QuotationForm from './QuotationForm';
import { Quotation } from '@/api/entities';
import { Invoice } from '@/api/entities';
import { User } from '@/api/entities';

export default function QuotationList({ 
    quotations = [], 
    customers = [], 
    items = [], 
    onRefresh, 
    isLoading, 
    period 
}) {
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [showQuotationModal, setShowQuotationModal] = useState(false);
    const [editingQuotation, setEditingQuotation] = useState(null);
    const [convertingQuotation, setConvertingQuotation] = useState(null);
    const { toast } = useToast();

    const getQuotationStatus = (quotation) => {
        if (quotation.status === 'accepted' || quotation.status === 'rejected' || quotation.status === 'converted') {
            return quotation.status;
        }
        if (isAfter(new Date(), new Date(quotation.valid_until))) {
            return 'expired';
        }
        return quotation.status || 'draft';
    };

    const getFilteredQuotations = useMemo(() => {
        if (!Array.isArray(quotations)) return [];

        return quotations.filter(quotation => {
            const matchesSearch = searchTerm === '' ||
                quotation.quotation_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                quotation.client_name?.toLowerCase().includes(searchTerm.toLowerCase());
            
            const status = getQuotationStatus(quotation);
            const matchesStatus = statusFilter === 'all' || status === statusFilter;
            
            return matchesSearch && matchesStatus;
        });
    }, [quotations, searchTerm, statusFilter]);

    const handleCreateNew = () => {
        setEditingQuotation(null);
        setShowQuotationModal(true);
    };

    const handleEdit = (quotation) => {
        setEditingQuotation(quotation);
        setShowQuotationModal(true);
    };

    const handleModalSuccess = () => {
        setShowQuotationModal(false);
        setEditingQuotation(null);
        onRefresh();
    };

    const handleConvertToInvoice = async (quotation) => {
        setConvertingQuotation(quotation.id);
        try {
            const user = await User.me();
            if (!user?.company_id) {
                throw new Error('User company information not found');
            }

            // Create invoice from quotation
            const invoiceData = {
                company_id: user.company_id,
                customer_id: quotation.customer_id,
                client_name: quotation.client_name,
                client_email: quotation.client_email,
                client_address: quotation.client_address,
                invoice_date: new Date().toISOString().split('T')[0],
                due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 days from now
                payment_terms: 'net_30',
                line_items: quotation.line_items,
                subtotal: quotation.subtotal,
                tax_amount: quotation.tax_amount,
                total_amount: quotation.total_amount,
                currency: quotation.currency,
                notes: `Converted from Quotation ${quotation.quotation_number}`,
                status: 'draft',
                balance_due: quotation.total_amount
            };

            const invoice = await Invoice.create(invoiceData);

            // Update quotation status to converted
            await Quotation.update(quotation.id, {
                ...quotation,
                status: 'converted',
                converted_invoice_id: invoice.id
            });

            toast({
                title: "Success",
                description: `Quotation converted to Invoice successfully!`
            });

            onRefresh();
        } catch (error) {
            console.error('Error converting quotation:', error);
            toast({
                title: "Error",
                description: "Failed to convert quotation to invoice",
                variant: "destructive"
            });
        } finally {
            setConvertingQuotation(null);
        }
    };

    const handleDuplicate = async (quotation) => {
        try {
            const duplicatedQuotation = {
                ...quotation,
                quotation_number: `QUO-${Date.now().toString().slice(-6)}`, // Generate new number
                quotation_date: new Date().toISOString().split('T')[0],
                valid_until: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                status: 'draft'
            };
            
            delete duplicatedQuotation.id;
            delete duplicatedQuotation.created_date;
            delete duplicatedQuotation.updated_date;
            delete duplicatedQuotation.converted_invoice_id;

            await Quotation.create(duplicatedQuotation);
            
            toast({
                title: "Success",
                description: "Quotation duplicated successfully"
            });

            onRefresh();
        } catch (error) {
            console.error('Error duplicating quotation:', error);
            toast({
                title: "Error",
                description: "Failed to duplicate quotation",
                variant: "destructive"
            });
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'draft': return 'bg-gray-100 text-gray-800 border-gray-200';
            case 'sent': return 'bg-blue-100 text-blue-800 border-blue-200';
            case 'accepted': return 'bg-green-100 text-green-800 border-green-200';
            case 'rejected': return 'bg-red-100 text-red-800 border-red-200';
            case 'expired': return 'bg-orange-100 text-orange-800 border-orange-200';
            case 'converted': return 'bg-purple-100 text-purple-800 border-purple-200';
            default: return 'bg-gray-100 text-gray-800 border-gray-200';
        }
    };

    return (
        <div className="space-y-6">
            <Card className="neu-card border-none shadow-none">
                <CardHeader className="pb-4">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <CardTitle className="text-xl font-bold text-neu-text-primary">
                            Quotations ({getFilteredQuotations.length})
                        </CardTitle>
                        <div className="flex gap-3 flex-wrap justify-end">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neu-text-secondary w-4 h-4" />
                                <Input
                                    placeholder="Search quotations..."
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
                                    <SelectItem value="all">All Status</SelectItem>
                                    <SelectItem value="draft">Draft</SelectItem>
                                    <SelectItem value="sent">Sent</SelectItem>
                                    <SelectItem value="accepted">Accepted</SelectItem>
                                    <SelectItem value="rejected">Rejected</SelectItem>
                                    <SelectItem value="expired">Expired</SelectItem>
                                    <SelectItem value="converted">Converted</SelectItem>
                                </SelectContent>
                            </Select>
                            <Button onClick={handleCreateNew} className="neu-button-interactive">
                                <Plus className="w-4 h-4 mr-2" />
                                New Quotation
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
                                        <TableHead className="text-neu-text-secondary font-medium">Quotation #</TableHead>
                                        <TableHead className="text-neu-text-secondary font-medium">Customer</TableHead>
                                        <TableHead className="text-neu-text-secondary font-medium">Date</TableHead>
                                        <TableHead className="text-neu-text-secondary font-medium">Valid Until</TableHead>
                                        <TableHead className="text-right text-neu-text-secondary font-medium">Amount</TableHead>
                                        <TableHead className="text-neu-text-secondary font-medium">Status</TableHead>
                                        <TableHead className="text-right text-neu-text-secondary font-medium">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {getFilteredQuotations.length > 0 ? getFilteredQuotations.map((quotation) => {
                                        const status = getQuotationStatus(quotation);

                                        return (
                                            <TableRow key={quotation.id} className="border-none hover:bg-gray-50/50">
                                                <TableCell className="font-medium text-neu-text-primary">
                                                    {quotation.quotation_number}
                                                </TableCell>
                                                <TableCell className="text-neu-text-primary max-w-xs truncate">
                                                    {quotation.client_name}
                                                </TableCell>
                                                <TableCell className="text-neu-text-secondary">
                                                    {format(new Date(quotation.quotation_date), "MMM dd, yyyy")}
                                                </TableCell>
                                                <TableCell className={status === 'expired' ? 'text-red-600 font-medium' : 'text-neu-text-secondary'}>
                                                    {format(new Date(quotation.valid_until), "MMM dd, yyyy")}
                                                </TableCell>
                                                <TableCell className="font-medium text-neu-text-primary text-right">
                                                    {quotation.currency} {quotation.total_amount?.toLocaleString()}
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant="secondary" className={`${getStatusColor(status)} border font-medium capitalize`}>
                                                        {status.replace('_', ' ')}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => handleEdit(quotation)}
                                                            className="h-8 w-8 neu-button"
                                                            title="Edit quotation"
                                                        >
                                                            <Edit className="h-4 w-4" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => handleDuplicate(quotation)}
                                                            className="h-8 w-8 neu-button"
                                                            title="Duplicate quotation"
                                                        >
                                                            <Copy className="h-4 w-4" />
                                                        </Button>
                                                        {status !== 'converted' && status !== 'expired' && (
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                onClick={() => handleConvertToInvoice(quotation)}
                                                                className="h-8 w-8 neu-button"
                                                                disabled={convertingQuotation === quotation.id}
                                                                title="Convert to invoice"
                                                            >
                                                                <CheckCircle2 className="h-4 w-4" />
                                                            </Button>
                                                        )}
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    }) : (
                                        <TableRow>
                                            <TableCell colSpan={7} className="text-center py-12 text-neu-text-secondary">
                                                <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                                                <p className="text-lg font-medium mb-2">No quotations found</p>
                                                <p>Create your first quotation to get started.</p>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>

            <QuotationForm
                isOpen={showQuotationModal}
                onClose={() => setShowQuotationModal(false)}
                onSuccess={handleModalSuccess}
                customers={customers}
                items={items}
                quotation={editingQuotation}
            />
        </div>
    );
}