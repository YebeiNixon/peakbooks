
import React, { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trash2, Plus, Loader2, X } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { Quotation } from '@/api/entities';
import { User } from '@/api/entities';

const VALIDITY_TERMS = {
    '7_days': { label: '7 Days', days: 7 },
    '15_days': { label: '15 Days', days: 15 },
    '30_days': { label: '30 Days', days: 30 },
    '60_days': { label: '60 Days', days: 60 },
    'custom': { label: 'Custom', days: null }
};

export default function QuotationForm({ 
    isOpen, 
    onClose, 
    onSuccess, 
    customers = [], 
    items = [], 
    quotation 
}) {
    const [formData, setFormData] = useState({
        customer_id: '',
        client_name: '',
        client_email: '',
        client_address: '',
        quotation_date: new Date().toISOString().split('T')[0],
        valid_until: '',
        validity_terms: '30_days',
        custom_days: 30,
        line_items: [{ item_id: '', description: '', quantity: 1, unit_price: 0, total: 0 }],
        subtotal: 0,
        tax_amount: 0,
        total_amount: 0,
        notes: '',
        currency: 'KES'
    });

    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { toast } = useToast();

    // Auto-calculate validity date when terms or quotation date changes
    const calculateValidityDate = useCallback((quotationDate, validityTerms, customDays) => {
        if (!quotationDate) return '';
        
        const startDate = new Date(quotationDate);
        let daysToAdd = 0;

        if (validityTerms === 'custom') {
            daysToAdd = parseInt(customDays) || 0;
        } else if (VALIDITY_TERMS[validityTerms]) {
            daysToAdd = VALIDITY_TERMS[validityTerms].days;
        }

        const validityDate = new Date(startDate);
        validityDate.setDate(validityDate.getDate() + daysToAdd);
        return validityDate.toISOString().split('T')[0];
    }, []);

    // Update validity date when terms change
    useEffect(() => {
        const newValidityDate = calculateValidityDate(formData.quotation_date, formData.validity_terms, formData.custom_days);
        setFormData(prev => ({ ...prev, valid_until: newValidityDate }));
    }, [formData.quotation_date, formData.validity_terms, formData.custom_days, calculateValidityDate]);

    useEffect(() => {
        if (isOpen) {
            if (quotation) {
                // Editing existing quotation
                const quotationDate = quotation.quotation_date || new Date().toISOString().split('T')[0];
                const validityTerms = quotation.validity_terms || '30_days';
                
                setFormData({
                    customer_id: quotation.customer_id || '',
                    client_name: quotation.client_name || '',
                    client_email: quotation.client_email || '',
                    client_address: quotation.client_address || '',
                    quotation_date: quotationDate,
                    valid_until: quotation.valid_until || '',
                    validity_terms: validityTerms,
                    custom_days: validityTerms === 'custom' ? 
                        Math.round((new Date(quotation.valid_until) - new Date(quotationDate)) / (1000 * 60 * 60 * 24)) : 30,
                    line_items: quotation.line_items || [{ item_id: '', description: '', quantity: 1, unit_price: 0, total: 0 }],
                    subtotal: quotation.subtotal || 0,
                    tax_amount: quotation.tax_amount || 0,
                    total_amount: quotation.total_amount || 0,
                    notes: quotation.notes || '',
                    currency: quotation.currency || 'KES'
                });
            } else {
                // Creating new quotation
                const today = new Date().toISOString().split('T')[0];
                const defaultValidityDate = calculateValidityDate(today, '30_days', 30);
                
                setFormData({
                    customer_id: '',
                    client_name: '',
                    client_email: '',
                    client_address: '',
                    quotation_date: today,
                    valid_until: defaultValidityDate,
                    validity_terms: '30_days',
                    custom_days: 30,
                    line_items: [{ item_id: '', description: '', quantity: 1, unit_price: 0, total: 0 }],
                    subtotal: 0,
                    tax_amount: 0,
                    total_amount: 0,
                    notes: '',
                    currency: 'KES'
                });
            }
            setErrors({});
        }
    }, [isOpen, quotation, calculateValidityDate]);

    const calculateTotals = useCallback(() => {
        const subtotal = formData.line_items.reduce((sum, item) => sum + (item.total || 0), 0);
        const taxAmount = subtotal * 0.16; // 16% VAT
        const totalAmount = subtotal + taxAmount;
        
        setFormData(prev => ({
            ...prev,
            subtotal: Math.round(subtotal * 100) / 100,
            tax_amount: Math.round(taxAmount * 100) / 100,
            total_amount: Math.round(totalAmount * 100) / 100
        }));
    }, [formData.line_items]);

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
        if (!formData.quotation_date) {
            newErrors.quotation_date = 'Quotation date is required';
        }
        if (!formData.valid_until) {
            newErrors.valid_until = 'Valid until date is required';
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

    const generateQuotationNumber = () => {
        const timestamp = Date.now().toString().slice(-6);
        return `QUO-${timestamp}`;
    };

    const handleSubmit = async () => {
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
            const user = await User.me();
            if (!user?.company_id) {
                throw new Error('User company information not found');
            }

            let quotationData = { ...formData };

            if (!quotation) {
                // Only generate quotation number for new quotations
                quotationData.quotation_number = generateQuotationNumber();
            }

            // Add required fields
            quotationData = {
                ...quotationData,
                company_id: user.company_id,
                status: 'draft'
            };

            if (quotation) {
                await Quotation.update(quotation.id, quotationData);
                toast({
                    title: "Success",
                    description: "Quotation updated successfully"
                });
            } else {
                await Quotation.create(quotationData);
                toast({
                    title: "Success",
                    description: "Quotation created successfully"
                });
            }

            onSuccess();
            onClose();
        } catch (error) {
            console.error('Error saving quotation:', error);
            toast({
                title: "Error",
                description: error.message || "Failed to save quotation",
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
                            {quotation ? 'Edit Quotation' : 'Create Quotation'}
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

                    {/* Dates and Validity Terms */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                            <Label htmlFor="quotation_date">Quotation Date *</Label>
                            <Input
                                id="quotation_date"
                                type="date"
                                value={formData.quotation_date}
                                onChange={e => setFormData(prev => ({ ...prev, quotation_date: e.target.value }))}
                                className={`neu-inset ${errors.quotation_date ? 'border-red-500' : ''}`}
                            />
                            {errors.quotation_date && <p className="text-red-500 text-sm mt-1">{errors.quotation_date}</p>}
                        </div>
                        
                        <div>
                            <Label htmlFor="validity_terms">Validity Terms</Label>
                            <Select 
                                value={formData.validity_terms} 
                                onValueChange={value => setFormData(prev => ({ ...prev, validity_terms: value }))}
                            >
                                <SelectTrigger className="neu-inset">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="neu-card">
                                    {Object.entries(VALIDITY_TERMS).map(([key, term]) => (
                                        <SelectItem key={key} value={key}>{term.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {formData.validity_terms === 'custom' && (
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
                            <Label htmlFor="valid_until">Valid Until *</Label>
                            <Input
                                id="valid_until"
                                type="date"
                                value={formData.valid_until}
                                onChange={e => setFormData(prev => ({ ...prev, valid_until: e.target.value }))}
                                className={`neu-inset ${errors.valid_until ? 'border-red-500' : ''}`}
                            />
                            {errors.valid_until && <p className="text-red-500 text-sm mt-1">{errors.valid_until}</p>}
                        </div>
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
                            placeholder="Additional notes for the quotation"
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
                            onClick={handleSubmit}
                            className="neu-button-interactive"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                <>Save Quotation</>
                            )}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
