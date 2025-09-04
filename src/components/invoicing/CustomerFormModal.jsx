import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Upload } from 'lucide-react';
import { useToast } from "@/components/ui/use-toast";
import { parseCustomerExcel } from '@/api/functions';
import { UploadFile } from '@/api/integrations';

export default function CustomerFormModal({ isOpen, customer, accountManagers, onSave, onCancel }) {
    const [formData, setFormData] = useState({
        customer_name: '',
        contact_person: '',
        email: '',
        phone_number: '',
        address: '',
        kra_pin: '',
        credit_limit: 0,
        opening_balance: 0,
        assigned_account_manager: ''
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        if (customer) {
            setFormData({
                customer_name: customer.customer_name || '',
                contact_person: customer.contact_person || '',
                email: customer.email || '',
                phone_number: customer.phone_number || '',
                address: customer.address || '',
                kra_pin: customer.kra_pin || '',
                credit_limit: customer.credit_limit || 0,
                opening_balance: customer.opening_balance || 0,
                assigned_account_manager: customer.assigned_account_manager || ''
            });
        } else {
            setFormData({
                customer_name: '',
                contact_person: '',
                email: '',
                phone_number: '',
                address: '',
                kra_pin: '',
                credit_limit: 0,
                opening_balance: 0,
                assigned_account_manager: ''
            });
        }
    }, [customer, isOpen]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.customer_name.trim()) {
            toast({
                title: "Error",
                description: "Customer name is required",
                variant: "destructive"
            });
            return;
        }

        setIsSubmitting(true);
        try {
            await onSave(formData, customer?.id);
        } catch (error) {
            console.error('Error saving customer:', error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleExcelUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setIsUploading(true);
        try {
            // Upload file first
            const uploadResult = await UploadFile({ file });
            const fileUrl = uploadResult.file_url;

            // Parse the Excel file
            const response = await parseCustomerExcel({ file_url: fileUrl });
            
            if (response.data && Array.isArray(response.data)) {
                const customers = response.data;
                let successCount = 0;
                let errorCount = 0;

                // Import customers one by one
                for (const customerData of customers) {
                    try {
                        await onSave(customerData);
                        successCount++;
                    } catch (error) {
                        console.error('Error importing customer:', customerData.customer_name, error);
                        errorCount++;
                    }
                }

                toast({
                    title: "Excel Import Complete",
                    description: `Successfully imported ${successCount} customers. ${errorCount > 0 ? `${errorCount} failed.` : ''}`
                });

                // Close modal after successful bulk import
                onCancel();
            } else {
                throw new Error('Invalid file format or no data found');
            }
        } catch (error) {
            console.error('Excel upload error:', error);
            toast({
                title: "Import Failed",
                description: "Failed to import customers from Excel. Please check file format.",
                variant: "destructive"
            });
        } finally {
            setIsUploading(false);
            e.target.value = ''; // Reset file input
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold">
                            {customer ? 'Edit Customer' : 'Add New Customer'}
                        </h2>
                        <div className="flex gap-2">
                            {!customer && (
                                <div className="relative">
                                    <input
                                        type="file"
                                        accept=".xlsx,.xls"
                                        onChange={handleExcelUpload}
                                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                        disabled={isUploading}
                                    />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        disabled={isUploading}
                                        className="flex items-center gap-2"
                                    >
                                        {isUploading ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                            <Upload className="h-4 w-4" />
                                        )}
                                        Import Excel
                                    </Button>
                                </div>
                            )}
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="customer_name">Customer Name *</Label>
                                <Input
                                    id="customer_name"
                                    value={formData.customer_name}
                                    onChange={(e) => setFormData(prev => ({ ...prev, customer_name: e.target.value }))}
                                    placeholder="Enter customer name"
                                    required
                                />
                            </div>
                            <div>
                                <Label htmlFor="contact_person">Contact Person</Label>
                                <Input
                                    id="contact_person"
                                    value={formData.contact_person}
                                    onChange={(e) => setFormData(prev => ({ ...prev, contact_person: e.target.value }))}
                                    placeholder="Primary contact person"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="email">Email</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                                    placeholder="customer@example.com"
                                />
                            </div>
                            <div>
                                <Label htmlFor="phone_number">Phone Number</Label>
                                <Input
                                    id="phone_number"
                                    value={formData.phone_number}
                                    onChange={(e) => setFormData(prev => ({ ...prev, phone_number: e.target.value }))}
                                    placeholder="+254..."
                                />
                            </div>
                        </div>

                        <div>
                            <Label htmlFor="address">Address</Label>
                            <Textarea
                                id="address"
                                value={formData.address}
                                onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                                placeholder="Full address"
                                rows={3}
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <Label htmlFor="kra_pin">KRA PIN</Label>
                                <Input
                                    id="kra_pin"
                                    value={formData.kra_pin}
                                    onChange={(e) => setFormData(prev => ({ ...prev, kra_pin: e.target.value }))}
                                    placeholder="P000000000A"
                                />
                            </div>
                            <div>
                                <Label htmlFor="credit_limit">Credit Limit (KES)</Label>
                                <Input
                                    id="credit_limit"
                                    type="number"
                                    min="0"
                                    value={formData.credit_limit}
                                    onChange={(e) => setFormData(prev => ({ ...prev, credit_limit: parseFloat(e.target.value) || 0 }))}
                                    placeholder="0"
                                />
                            </div>
                            <div>
                                <Label htmlFor="opening_balance">Opening Balance (KES)</Label>
                                <Input
                                    id="opening_balance"
                                    type="number"
                                    value={formData.opening_balance}
                                    onChange={(e) => setFormData(prev => ({ ...prev, opening_balance: parseFloat(e.target.value) || 0 }))}
                                    placeholder="0"
                                />
                            </div>
                        </div>

                        {accountManagers && accountManagers.length > 0 && (
                            <div>
                                <Label htmlFor="assigned_account_manager">Assigned Account Manager</Label>
                                <Select
                                    value={formData.assigned_account_manager}
                                    onValueChange={(value) => setFormData(prev => ({ ...prev, assigned_account_manager: value }))}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select account manager" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value={null}>No Assignment</SelectItem>
                                        {accountManagers.map((manager) => (
                                            <SelectItem key={manager.email} value={manager.email}>
                                                {manager.full_name} ({manager.email})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}

                        <div className="flex justify-end gap-3 pt-6">
                            <Button type="button" variant="outline" onClick={onCancel}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                                {customer ? 'Update Customer' : 'Add Customer'}
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}