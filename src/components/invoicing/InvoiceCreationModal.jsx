
import React, { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trash2, Plus, Send, Loader2, X } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import InvoiceNumberService from '../services/InvoiceNumberService';

const PAYMENT_TERMS = {
    'due_on_receipt': { label: 'Due on Receipt', days: 0 },
    'net_7': { label: '7 Days', days: 7 },
    'net_15': { label: '15 Days', days: 15 },
    'net_30': { label: '30 Days', days: 30 },
    'net_60': { label: '60 Days', days: 60 },
    'custom': { label: 'Custom', days: null }
};

export default function InvoiceCreationModal({ 
    isOpen, 
    onClose, 
    onSuccess, 
    customers = [], 
    items = [], 
    invoice, 
    user, 
    companyProfile 
}) {
    const [formData, setFormData] = useState({
        customer_id: '',
        client_name: '',
        client_email: '',
        client_address: '',
        invoice_date: new Date().toISOString().split('T')[0],
        due_date: '',
        payment_terms: 'net_30',
        custom_days: 30,
        line_items: [{ item_id: '', description: '', quantity: 1, unit_price: 0, total: 0 }],
        subtotal: 0,
        tax_amount: 0,
        total_amount: 0,
        vat_treatment: 'exclusive',
        notes: '',
        currency: 'KES'
    });

    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { toast } = useToast();

    // Auto-calculate due date when payment terms or invoice date changes
    const calculateDueDate = useCallback((invoiceDate, paymentTerms, customDays) => {
        if (!invoiceDate) return '';
        
        const startDate = new Date(invoiceDate);
        let daysToAdd = 0;

        if (paymentTerms === 'custom') {
            daysToAdd = parseInt(customDays) || 0;
        } else if (PAYMENT_TERMS[paymentTerms]) {
            daysToAdd = PAYMENT_TERMS[paymentTerms].days;
        }

        const dueDate = new Date(startDate);
        dueDate.setDate(dueDate.getDate() + daysToAdd);
        return dueDate.toISOString().split('T')[0];
    }, []);

    // Update due date when terms change
    useEffect(() => {
        const newDueDate = calculateDueDate(formData.invoice_date, formData.payment_terms, formData.custom_days);
        setFormData(prev => ({ ...prev, due_date: newDueDate }));
    }, [formData.invoice_date, formData.payment_terms, formData.custom_days, calculateDueDate]);

    useEffect(() => {
        if (isOpen) {
            if (invoice) {
                // Editing existing invoice
                const invoiceDate = invoice.invoice_date || new Date().toISOString().split('T')[0];
                const paymentTerms = invoice.payment_terms || 'net_30';
                
                setFormData({
                    customer_id: invoice.customer_id || '',
                    client_name: invoice.client_name || '',
                    client_email: invoice.client_email || '',
                    client_address: invoice.client_address || '',
                    invoice_date: invoiceDate,
                    due_date: invoice.due_date || '',
                    payment_terms: paymentTerms,
                    custom_days: paymentTerms === 'custom' ? 
                        Math.round((new Date(invoice.due_date) - new Date(invoiceDate)) / (1000 * 60 * 60 * 24)) : 30,
                    line_items: invoice.line_items || [{ item_id: '', description: '', quantity: 1, unit_price: 0, total: 0 }],
                    subtotal: invoice.subtotal || 0,
                    tax_amount: invoice.tax_amount || 0,
                    total_amount: invoice.total_amount || 0,
                    vat_treatment: invoice.vat_treatment || 'exclusive',
                    notes: invoice.notes || '',
                    currency: invoice.currency || 'KES'
                });
            } else {
                // Creating new invoice
                const today = new Date().toISOString().split('T')[0];
                const defaultDueDate = calculateDueDate(today, 'net_30', 30);
                
                setFormData({
                    customer_id: '',
                    client_name: '',
                    client_email: '',
                    client_address: '',
                    invoice_date: today,
                    due_date: defaultDueDate,
                    payment_terms: 'net_30',
                    custom_days: 30,
                    line_items: [{ item_id: '', description: '', quantity: 1, unit_price: 0, total: 0 }],
                    subtotal: 0,
                    tax_amount: 0,
                    total_amount: 0,
                    vat_treatment: 'exclusive',
                    notes: '',
                    currency: 'KES'
                });
            }
            setErrors({});
        }
    }, [isOpen, invoice, calculateDueDate]);

    const calculateTotals = useCallback(() => {
        const subtotal = formData.line_items.reduce((sum, item) => sum + (item.total || 0), 0);
        let taxAmount = 0;
        
        if (formData.vat_treatment === 'exclusive') {
            taxAmount = subtotal * 0.16; // 16% VAT
        } else {
            // VAT inclusive - extract the VAT from the total
            taxAmount = (subtotal * 16) / 116;
        }
        
        const totalAmount = formData.vat_treatment === 'exclusive' ? subtotal + taxAmount : subtotal;
        
        setFormData(prev => ({
            ...prev,
            subtotal: Math.round(subtotal * 100) / 100,
            tax_amount: Math.round(taxAmount * 100) / 100,
            total_amount: Math.round(totalAmount * 100) / 100
        }));
    }, [formData.line_items, formData.vat_treatment]);

    useEffect(() => {
        calculateTotals();
    }, [calculateTotals]);

    const handleCustomerChange = (customerId) => {
        const customer = customers.find(c => c.id === customerId);
        setFormData(prev => ({
            ...prev,
            customer_id: customerId,
            client_name: customer?.customer_name || '',
            client_email: customer?.email || '',
            client_address: customer?.address || ''
        }));
    };

    const handleLineItemChange = (index, field, value) => {
        const newLineItems = [...formData.line_items];
        newLineItems[index][field] = value;

        if (field === 'item_id') {
            const item = items.find(i => i.id === value);
            if (item) {
                newLineItems[index].description = item.description || item.item_name;
                newLineItems[index].unit_price = item.unit_price || 0;
            }
        }

        if (field === 'quantity' || field === 'unit_price') {
            const quantity = parseFloat(newLineItems[index].quantity) || 0;
            const unitPrice = parseFloat(newLineItems[index].unit_price) || 0;
            newLineItems[index].total = quantity * unitPrice;
        }

        setFormData(prev => ({ ...prev, line_items: newLineItems }));
    };

    const addLineItem = () => {
        setFormData(prev => ({
            ...prev,
            line_items: [...prev.line_items, { item_id: '', description: '', quantity: 1, unit_price: 0, total: 0 }]
        }));
    };

    const removeLineItem = (index) => {
        if (formData.line_items.length > 1) {
            const newLineItems = formData.line_items.filter((_, i) => i !== index);
            setFormData(prev => ({ ...prev, line_items: newLineItems }));
        }
    };

    const validateForm = () => {
        const newErrors = {};

        if (!formData.client_name.trim()) {
            newErrors.client_name = 'Client name is required';
        }
        if (!formData.invoice_date) {
            newErrors.invoice_date = 'Invoice date is required';
        }
        if (!formData.due_date) {
            newErrors.due_date = 'Due date is required';
        }
        if (formData.line_items.length === 0) {
            newErrors.line_items = 'At least one line item is required';
        }

        const hasValidLineItem = formData.line_items.some(item => 
            item.description && item.quantity > 0 && item.unit_price > 0
        );
        if (!hasValidLineItem) {
            newErrors.line_items = 'At least one valid line item is required';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (shouldSend = false) => {
        if (!validateForm()) {
            toast({
                title: "Validation Error",
                description: "Please fix the errors in the form",
                variant: "destructive"
            });
            return;
        }

        setIsSubmitting(true);
        try {
            let invoiceData = { ...formData };

            if (!invoice) {
                // Only generate invoice number for new invoices
                const invoiceNumber = await InvoiceNumberService.generateNext(user, companyProfile);
                invoiceData.invoice_number = invoiceNumber;
            }

            // Add required fields
            invoiceData = {
                ...invoiceData,
                company_id: user?.company_id,
                branch_id: user?.branch_id || null,
                balance_due: invoiceData.total_amount,
                status: 'draft'
            };

            await onSuccess(invoiceData, shouldSend);
            onClose();
        } catch (error) {
            console.error('Error saving invoice:', error);
            toast({
                title: "Error",
                description: error.message || "Failed to save invoice",
                variant: "destructive"
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto neu-card border-none">
                <DialogHeader>
                    <div className="flex justify-between items-center">
                        <DialogTitle className="text-2xl font-bold text-neu-text-primary">
                            {invoice ? 'Edit Invoice' : 'Create Invoice'}
                        </DialogTitle>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={onClose}
                            className="neu-button"
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                </DialogHeader>

                <div className="space-y-6">
                    {/* Customer Selection */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="customer">Select Customer</Label>
                            <Select value={formData.customer_id} onValueChange={handleCustomerChange}>
                                <SelectTrigger className="neu-inset">
                                    <SelectValue placeholder="Choose a customer" />
                                </SelectTrigger>
                                <SelectContent className="neu-card">
                                    {customers.map(customer => (
                                        <SelectItem key={customer.id} value={customer.id}>
                                            {customer.customer_name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label htmlFor="currency">Currency</Label>
                            <Select value={formData.currency} onValueChange={value => setFormData(prev => ({ ...prev, currency: value }))}>
                                <SelectTrigger className="neu-inset">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="neu-card">
                                    <SelectItem value="KES">KES - Kenyan Shilling</SelectItem>
                                    <SelectItem value="USD">USD - US Dollar</SelectItem>
                                    <SelectItem value="EUR">EUR - Euro</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Client Information */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <Label htmlFor="client_name">Client Name *</Label>
                            <Input
                                id="client_name"
                                value={formData.client_name}
                                onChange={e => setFormData(prev => ({ ...prev, client_name: e.target.value }))}
                                className={`neu-inset ${errors.client_name ? 'border-red-500' : ''}`}
                                placeholder="Client name"
                            />
                            {errors.client_name && <p className="text-red-500 text-sm mt-1">{errors.client_name}</p>}
                        </div>
                        <div>
                            <Label htmlFor="client_email">Client Email</Label>
                            <Input
                                id="client_email"
                                type="email"
                                value={formData.client_email}
                                onChange={e => setFormData(prev => ({ ...prev, client_email: e.target.value }))}
                                className="neu-inset"
                                placeholder="client@email.com"
                            />
                        </div>
                        <div>
                            <Label htmlFor="client_address">Client Address</Label>
                            <Input
                                id="client_address"
                                value={formData.client_address}
                                onChange={e => setFormData(prev => ({ ...prev, client_address: e.target.value }))}
                                className="neu-inset"
                                placeholder="Client address"
                            />
                        </div>
                    </div>

                    {/* Dates and Payment Terms */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                            <Label htmlFor="invoice_date">Invoice Date *</Label>
                            <Input
                                id="invoice_date"
                                type="date"
                                value={formData.invoice_date}
                                onChange={e => setFormData(prev => ({ ...prev, invoice_date: e.target.value }))}
                                className={`neu-inset ${errors.invoice_date ? 'border-red-500' : ''}`}
                            />
                            {errors.invoice_date && <p className="text-red-500 text-sm mt-1">{errors.invoice_date}</p>}
                        </div>
                        
                        <div>
                            <Label htmlFor="payment_terms">Payment Terms</Label>
                            <Select 
                                value={formData.payment_terms} 
                                onValueChange={value => setFormData(prev => ({ ...prev, payment_terms: value }))}
                            >
                                <SelectTrigger className="neu-inset">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="neu-card">
                                    {Object.entries(PAYMENT_TERMS).map(([key, term]) => (
                                        <SelectItem key={key} value={key}>{term.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {formData.payment_terms === 'custom' && (
                            <div>
                                <Label htmlFor="custom_days">Custom Days</Label>
                                <Input
                                    id="custom_days"
                                    type="number"
                                    min="0"
                                    value={formData.custom_days}
                                    onChange={e => setFormData(prev => ({ ...prev, custom_days: parseInt(e.target.value) || 0 }))}
                                    className="neu-inset"
                                    placeholder="Days"
                                />
                            </div>
                        )}

                        <div>
                            <Label htmlFor="due_date">Due Date *</Label>
                            <Input
                                id="due_date"
                                type="date"
                                value={formData.due_date}
                                onChange={e => setFormData(prev => ({ ...prev, due_date: e.target.value }))}
                                className={`neu-inset ${errors.due_date ? 'border-red-500' : ''}`}
                            />
                            {errors.due_date && <p className="text-red-500 text-sm mt-1">{errors.due_date}</p>}
                        </div>
                    </div>

                    {/* VAT Treatment */}
                    <div>
                        <Label>VAT Treatment</Label>
                        <Select value={formData.vat_treatment} onValueChange={value => setFormData(prev => ({ ...prev, vat_treatment: value }))}>
                            <SelectTrigger className="neu-inset w-48">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="neu-card">
                                <SelectItem value="exclusive">VAT Exclusive (add 16%)</SelectItem>
                                <SelectItem value="inclusive">VAT Inclusive (prices include 16%)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Line Items */}
                    <div>
                        <div className="flex justify-between items-center mb-4">
                            <Label className="text-lg font-semibold">Line Items</Label>
                            <Button type="button" onClick={addLineItem} className="neu-button-interactive">
                                <Plus className="w-4 h-4 mr-2" />
                                Add Item
                            </Button>
                        </div>
                        
                        {errors.line_items && <p className="text-red-500 text-sm mb-4">{errors.line_items}</p>}

                        <div className="space-y-4">
                            {formData.line_items.map((item, index) => (
                                <div key={index} className="neu-inset p-4 rounded-2xl">
                                    <div className="grid grid-cols-1 md:grid-cols-6 gap-4 items-end">
                                        <div>
                                            <Label>Select Item</Label>
                                            <Select 
                                                value={item.item_id} 
                                                onValueChange={value => handleLineItemChange(index, 'item_id', value)}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Choose item" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {items.map(availableItem => (
                                                        <SelectItem key={availableItem.id} value={availableItem.id}>
                                                            {availableItem.item_name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div>
                                            <Label>Description *</Label>
                                            <Input
                                                value={item.description}
                                                onChange={e => handleLineItemChange(index, 'description', e.target.value)}
                                                placeholder="Item description"
                                            />
                                        </div>
                                        <div>
                                            <Label>Quantity *</Label>
                                            <Input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={item.quantity}
                                                onChange={e => handleLineItemChange(index, 'quantity', parseFloat(e.target.value) || 0)}
                                            />
                                        </div>
                                        <div>
                                            <Label>Unit Price *</Label>
                                            <Input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={item.unit_price}
                                                onChange={e => handleLineItemChange(index, 'unit_price', parseFloat(e.target.value) || 0)}
                                            />
                                        </div>
                                        <div>
                                            <Label>Total</Label>
                                            <Input
                                                value={item.total.toFixed(2)}
                                                disabled
                                                className="bg-gray-50"
                                            />
                                        </div>
                                        <div>
                                            <Button
                                                type="button"
                                                variant="destructive"
                                                size="icon"
                                                onClick={() => removeLineItem(index)}
                                                disabled={formData.line_items.length <= 1}
                                                className="neu-button"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Totals */}
                    <div className="neu-inset p-6 rounded-2xl">
                        <div className="space-y-2">
                            <div className="flex justify-between">
                                <span>Subtotal:</span>
                                <span>{formData.currency} {formData.subtotal.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span>VAT (16%):</span>
                                <span>{formData.currency} {formData.tax_amount.toFixed(2)}</span>
                            </div>
                            <div className="border-t pt-2">
                                <div className="flex justify-between font-bold text-lg">
                                    <span>Total:</span>
                                    <span>{formData.currency} {formData.total_amount.toFixed(2)}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Notes */}
                    <div>
                        <Label htmlFor="notes">Notes</Label>
                        <Textarea
                            id="notes"
                            value={formData.notes}
                            onChange={e => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                            className="neu-inset"
                            placeholder="Additional notes for the invoice"
                            rows={3}
                        />
                    </div>

                    {/* Actions */}
                    <div className="flex justify-end space-x-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            className="neu-button"
                            disabled={isSubmitting}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            onClick={() => handleSubmit(false)}
                            className="neu-button-primary"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                <>Save Draft</>
                            )}
                        </Button>
                        <Button
                            type="button"
                            onClick={() => handleSubmit(true)}
                            className="neu-button-interactive"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Saving & Sending...
                                </>
                            ) : (
                                <>
                                    <Send className="w-4 h-4 mr-2" />
                                    Save & Send
                                </>
                            )}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
