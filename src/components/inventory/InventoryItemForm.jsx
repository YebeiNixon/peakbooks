import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/components/ui/use-toast';
import { Item } from '@/api/entities';
import { User } from '@/api/entities';
import { Loader2 } from 'lucide-react';

export default function InventoryItemForm({ item: editingItem, suppliers, onSuccess, onCancel }) {
    const [formData, setFormData] = useState({
        item_name: '',
        description: '',
        unit_price: 0,
        cost_price: 0,
        item_type: 'inventory',
        is_trackable: true,
        current_stock: 0,
        reorder_point: 0,
        supplier_id: ''
    });
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        if (editingItem) {
            setFormData(editingItem);
        }
    }, [editingItem]);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleSave = async () => {
        setIsLoading(true);
        try {
            const user = await User.me();
            const dataToSave = {
                ...formData,
                company_id: user.company_id,
                unit_price: parseFloat(formData.unit_price) || 0,
                cost_price: parseFloat(formData.cost_price) || 0,
                current_stock: parseInt(formData.current_stock, 10) || 0,
                reorder_point: parseInt(formData.reorder_point, 10) || 0,
            };

            if (editingItem?.id) {
                await Item.update(editingItem.id, dataToSave);
                toast({ title: "Item Updated Successfully" });
            } else {
                await Item.create(dataToSave);
                toast({ title: "Item Created Successfully" });
            }
            onSuccess();
        } catch (error) {
            console.error("Failed to save item:", error);
            toast({ title: "Save Failed", description: error.message, variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="space-y-4 max-w-2xl mx-auto p-4">
            <h2 className="text-2xl font-bold">{editingItem ? 'Edit Item' : 'Create New Item'}</h2>
            
            {/* ... Other form fields for item_name, description etc ... */}

            <div className="grid grid-cols-2 gap-4">
                <div>
                    <Label htmlFor="current_stock">Current Stock</Label>
                    <Input type="number" name="current_stock" value={formData.current_stock} onChange={handleChange} disabled={!formData.is_trackable} />
                </div>
                <div>
                    <Label htmlFor="reorder_point">Re-order Point</Label>
                    <Input type="number" name="reorder_point" value={formData.reorder_point} onChange={handleChange} disabled={!formData.is_trackable} />
                </div>
            </div>

            {/* ... Other form fields for supplier etc ... */}

            <div className="flex justify-end gap-4">
                <Button variant="outline" onClick={onCancel}>Cancel</Button>
                <Button onClick={handleSave} disabled={isLoading}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Item
                </Button>
            </div>
        </div>
    );
}