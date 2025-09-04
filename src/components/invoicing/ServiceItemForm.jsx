import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { Item } from '@/api/entities';
import { Textarea } from '@/components/ui/textarea';

export default function ServiceItemForm({ isOpen, onClose, onSuccess }) {
    const [formData, setFormData] = useState({
        item_name: '',
        description: '',
        unit_price: 0,
        item_type: 'service',
        is_trackable: false,
    });
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            const newItem = await Item.create(formData);
            toast({ title: "Service created successfully" });
            onSuccess(newItem); // Pass the new item back
        } catch (error) {
            toast({ title: "Error", description: `Failed to save service: ${error.message}`, variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    };

    if (!isOpen) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Create New Service</DialogTitle>
                    <DialogDescription>
                        Quickly add a new service to use on this invoice.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    <div>
                        <Label htmlFor="item_name">Service Name *</Label>
                        <Input id="item_name" name="item_name" value={formData.item_name} onChange={handleChange} required />
                    </div>
                    <div>
                        <Label htmlFor="unit_price">Default Price (KES) *</Label>
                        <Input id="unit_price" name="unit_price" type="number" value={formData.unit_price} onChange={handleChange} required />
                    </div>
                    <div>
                        <Label htmlFor="description">Description</Label>
                        <Textarea id="description" name="description" value={formData.description} onChange={handleChange} />
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
                        <Button type="submit" disabled={isSaving}>{isSaving ? 'Saving...' : 'Save Service'}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}