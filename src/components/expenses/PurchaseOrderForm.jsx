import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { DatePicker } from '@/components/ui/date-picker';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2, Plus, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { PurchaseOrder } from '@/api/entities';
import { User } from '@/api/entities';

export default function PurchaseOrderForm({ po, suppliers = [], items = [], onSuccess, onCancel }) {
    const [formData, setFormData] = useState({
        supplier_id: '',
        order_date: new Date(),
        expected_delivery_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        line_items: [{ item_id: '', description: '', quantity: 1, unit_cost: 0, total: 0 }],
        notes: '',
        status: 'draft'
    });
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        if (po) {
            setFormData({
                ...po,
                order_date: po.order_date ? new Date(po.order_date) : new Date(),
                expected_delivery_date: po.expected_delivery_date ? new Date(po.expected_delivery_date) : new Date()
            });
        }
    }, [po]);

    const calculateTotals = useCallback((lineItems) => {
        const subtotal = lineItems.reduce((acc, item) => acc + (item.total || 0), 0);
        const tax_amount = 0;
        const total_amount = subtotal + tax_amount;
        return { subtotal, tax_amount, total_amount };
    }, []);

    const handleLineItemChange = (index, field, value) => {
        const newLineItems = [...formData.line_items];
        const currentItem = newLineItems[index];
        currentItem[field] = value;

        if (field === 'item_id') {
            const selectedItem = items.find(i => i.id === value);
            if (selectedItem) {
                currentItem.description = selectedItem.description || selectedItem.item_name;
                currentItem.unit_cost = selectedItem.cost_price || 0;
            }
        }

        const quantity = parseFloat(currentItem.quantity) || 0;
        const unitCost = parseFloat(currentItem.unit_cost) || 0;
        currentItem.total = quantity * unitCost;

        setFormData(prev => ({ ...prev, line_items: newLineItems }));
    };

    const addLineItem = () => {
        setFormData(prev => ({
            ...prev,
            line_items: [...prev.line_items, { item_id: '', description: '', quantity: 1, unit_cost: 0, total: 0 }]
        }));
    };

    const removeLineItem = (index) => {
        const newLineItems = formData.line_items.filter((_, i) => i !== index);
        setFormData(prev => ({ ...prev, line_items: newLineItems }));
    };

    const handleSave = async () => {
        setIsLoading(true);
        try {
            const user = await User.me();
            const totals = calculateTotals(formData.line_items);
            const dataToSave = {
                ...formData,
                ...totals,
                company_id: user.company_id,
                po_number: `PO-${Date.now()}`,
                supplier_name: suppliers.find(s => s.id === formData.supplier_id)?.supplier_name || 'N/A',
                order_date: formData.order_date.toISOString().split('T')[0],
                expected_delivery_date: formData.expected_delivery_date.toISOString().split('T')[0],
            };

            if (po?.id) {
                await PurchaseOrder.update(po.id, dataToSave);
                toast({ title: "Purchase Order Updated" });
            } else {
                await PurchaseOrder.create(dataToSave);
                toast({ title: "Purchase Order Created" });
            }
            onSuccess();
        } catch (error) {
            console.error("Failed to save PO:", error);
            toast({ title: "Save Failed", description: error.message, variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    };

    const { subtotal, total_amount } = calculateTotals(formData.line_items);

    return (
        <div className="space-y-6 p-4 neu-card max-w-4xl mx-auto my-8">
            <h2 className="text-2xl font-bold">{po ? 'Edit' : 'Create'} Purchase Order</h2>
            <div className="grid md:grid-cols-2 gap-4">
                <div>
                    <Label htmlFor="supplier">Supplier</Label>
                    <Select value={formData.supplier_id} onValueChange={(value) => setFormData(prev => ({...prev, supplier_id: value}))}>
                        <SelectTrigger><SelectValue placeholder="Select a supplier" /></SelectTrigger>
                        <SelectContent>
                            {suppliers.map(s => <SelectItem key={s.id} value={s.id}>{s.supplier_name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                     <div>
                        <Label>Order Date</Label>
                        <DatePicker date={formData.order_date} onSelect={date => setFormData(prev => ({...prev, order_date: date}))} />
                    </div>
                    <div>
                        <Label>Expected Delivery</Label>
                        <DatePicker date={formData.expected_delivery_date} onSelect={date => setFormData(prev => ({...prev, expected_delivery_date: date}))} />
                    </div>
                </div>
            </div>

            <div className="space-y-2">
                <Label>Line Items</Label>
                <div className="space-y-2">
                    {formData.line_items.map((item, index) => (
                        <div key={index} className="flex gap-2 items-end p-2 neu-inset rounded-lg">
                            <div className="flex-grow">
                                <Label className="text-xs">Item</Label>
                                <Select value={item.item_id} onValueChange={value => handleLineItemChange(index, 'item_id', value)}>
                                    <SelectTrigger><SelectValue placeholder="Select item" /></SelectTrigger>
                                    <SelectContent>
                                        {items.map(i => <SelectItem key={i.id} value={i.id}>{i.item_name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="w-24">
                                <Label className="text-xs">Quantity</Label>
                                <Input type="number" value={item.quantity} onChange={e => handleLineItemChange(index, 'quantity', e.target.value)} />
                            </div>
                            <div className="w-24">
                                <Label className="text-xs">Unit Cost</Label>
                                <Input type="number" value={item.unit_cost} onChange={e => handleLineItemChange(index, 'unit_cost', e.target.value)} />
                            </div>
                            <div className="w-24">
                                <Label className="text-xs">Total</Label>
                                <Input type="number" value={item.total} readOnly />
                            </div>
                            <Button variant="ghost" size="icon" onClick={() => removeLineItem(index)}><Trash2 className="h-4 w-4" /></Button>
                        </div>
                    ))}
                </div>
                <Button variant="outline" onClick={addLineItem}><Plus className="h-4 w-4 mr-2" />Add Item</Button>
            </div>
            
            <div className="flex justify-end font-bold text-lg">
                Total: KES {total_amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>

            <div>
                <Label>Notes / Terms</Label>
                <Textarea value={formData.notes} onChange={e => setFormData(prev => ({...prev, notes: e.target.value}))} />
            </div>

            <div className="flex justify-end gap-4">
                <Button variant="outline" onClick={onCancel}>Cancel</Button>
                <Button onClick={handleSave} disabled={isLoading}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {po?.id ? 'Update' : 'Save'} Purchase Order
                </Button>
            </div>
        </div>
    );
}