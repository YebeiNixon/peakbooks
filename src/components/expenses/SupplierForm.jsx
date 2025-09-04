import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/components/ui/use-toast';
import { Supplier } from '@/api/entities';

export default function SupplierForm({ supplier, onSave, onCancel }) {
    const [formData, setFormData] = useState({
        supplier_name: supplier?.supplier_name || '',
        contact_person: supplier?.contact_person || '',
        contact_email: supplier?.contact_email || '',
        phone_number: supplier?.phone_number || '',
        address: supplier?.address || '',
        kra_pin: supplier?.kra_pin || '',
        category: supplier?.category || '',
        rating: supplier?.rating || 3,
        payment_terms: supplier?.payment_terms || 'net_30',
        notes: supplier?.notes || ''
    });
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            if (supplier) {
                await Supplier.update(supplier.id, formData);
                toast({ title: "Success", description: "Supplier updated successfully." });
            } else {
                await Supplier.create(formData);
                toast({ title: "Success", description: "Supplier created successfully." });
            }
            onSave();
        } catch (error) {
            console.error('Error saving supplier:', error);
            toast({ title: "Error", description: "Failed to save supplier.", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <Label htmlFor="supplier_name">Supplier Name *</Label>
                    <Input
                        id="supplier_name"
                        value={formData.supplier_name}
                        onChange={(e) => setFormData({ ...formData, supplier_name: e.target.value })}
                        required
                    />
                </div>
                <div>
                    <Label htmlFor="contact_person">Contact Person</Label>
                    <Input
                        id="contact_person"
                        value={formData.contact_person}
                        onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
                    />
                </div>
                <div>
                    <Label htmlFor="contact_email">Email</Label>
                    <Input
                        id="contact_email"
                        type="email"
                        value={formData.contact_email}
                        onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })}
                    />
                </div>
                <div>
                    <Label htmlFor="phone_number">Phone</Label>
                    <Input
                        id="phone_number"
                        value={formData.phone_number}
                        onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                    />
                </div>
                <div>
                    <Label htmlFor="kra_pin">KRA PIN</Label>
                    <Input
                        id="kra_pin"
                        value={formData.kra_pin}
                        onChange={(e) => setFormData({ ...formData, kra_pin: e.target.value })}
                    />
                </div>
                <div>
                    <Label htmlFor="category">Category</Label>
                    <Input
                        id="category"
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        placeholder="e.g., Office Supplies, Raw Materials"
                    />
                </div>
                <div>
                    <Label htmlFor="rating">Rating (1-5)</Label>
                    <Select value={formData.rating.toString()} onValueChange={(value) => setFormData({ ...formData, rating: parseInt(value) })}>
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="1">1 - Poor</SelectItem>
                            <SelectItem value="2">2 - Fair</SelectItem>
                            <SelectItem value="3">3 - Good</SelectItem>
                            <SelectItem value="4">4 - Very Good</SelectItem>
                            <SelectItem value="5">5 - Excellent</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div>
                    <Label htmlFor="payment_terms">Payment Terms</Label>
                    <Select value={formData.payment_terms} onValueChange={(value) => setFormData({ ...formData, payment_terms: value })}>
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="due_on_receipt">Due on Receipt</SelectItem>
                            <SelectItem value="net_30">Net 30</SelectItem>
                            <SelectItem value="net_60">Net 60</SelectItem>
                            <SelectItem value="net_90">Net 90</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>
            
            <div>
                <Label htmlFor="address">Address</Label>
                <Textarea
                    id="address"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                />
            </div>
            
            <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="General notes about this supplier"
                />
            </div>

            <div className="flex justify-end space-x-4">
                <Button type="button" variant="outline" onClick={onCancel}>
                    Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                    {isLoading ? 'Saving...' : supplier ? 'Update Supplier' : 'Create Supplier'}
                </Button>
            </div>
        </form>
    );
}