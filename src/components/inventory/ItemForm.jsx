
import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from '@/components/ui/use-toast';
import { Item } from '@/api/entities';
import { User } from '@/api/entities'; // Import User entity
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const unitsOfMeasurement = [
    { value: "piece", label: "Piece(s)" },
    { value: "kg", label: "Kilogram (kg)" },
    { value: "g", label: "Gram (g)" },
    { value: "mg", label: "Milligram (mg)" },
    { value: "l", label: "Liter (l)" },
    { value: "ml", label: "Milliliter (ml)" },
    { value: "m", label: "Meter (m)" },
    { value: "cm", label: "Centimeter (cm)" },
    { value: "sq_m", label: "Square Meter (sq m)" },
    { value: "pack", label: "Pack(s)" },
    { value: "box", label: "Box(es)" },
    { value: "carton", label: "Carton(s)" },
    { value: "dozen", label: "Dozen(s)" },
    { value: "plate", label: "Plate(s)" },
    { value: "portion", label: "Portion(s)" },
    { value: "bottle", label: "Bottle(s)" },
    { value: "can", label: "Can(s)" },
    { value: "sheet", label: "Sheet(s)" },
    { value: "roll", label: "Roll(s)" },
];

export default function ItemForm({ itemToEdit, onSave, onCancel, suppliers = [], terminology }) {
    const [item, setItem] = useState({
        item_type: 'product',
        item_name: '',
        description: '',
        unit_price: '',
        unit_of_measurement: 'piece',
        is_trackable: false,
        unit_cost: '',
        current_stock: '',
        reorder_level: '',
    });
    const { toast } = useToast();

    useEffect(() => {
        if (itemToEdit) {
            setItem({
                item_type: itemToEdit.item_type || 'product',
                item_name: itemToEdit.item_name || '',
                description: itemToEdit.description || '',
                unit_price: itemToEdit.unit_price || '',
                unit_of_measurement: itemToEdit.unit_of_measurement || 'piece',
                is_trackable: itemToEdit.is_trackable || false,
                unit_cost: itemToEdit.unit_cost || '',
                current_stock: itemToEdit.current_stock || '',
                reorder_level: itemToEdit.reorder_level || '',
            });
        }
    }, [itemToEdit]);

    const handleChange = (field, value) => {
        setItem(prev => ({ ...prev, [field]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            // **THE FIX:** Get current user and include company_id
            const user = await User.me();
            if (!user?.company_id) {
                toast({
                    title: "Error",
                    description: "User company information not found. Please refresh and try again.",
                    variant: "destructive"
                });
                return;
            }

            const dataToSave = {
                company_id: user.company_id, // **CRITICAL FIX:** Always include company_id
                ...item,
                unit_price: parseFloat(item.unit_price) || 0,
                is_trackable: item.item_type === 'product' ? item.is_trackable : false,
                unit_cost: item.item_type === 'product' && item.is_trackable ? parseFloat(item.unit_cost || 0) : 0,
                current_stock: item.item_type === 'product' && item.is_trackable ? parseFloat(item.current_stock || 0) : 0,
                reorder_level: item.item_type === 'product' && item.is_trackable ? parseFloat(item.reorder_level || 0) : 0,
                unit_of_measurement: item.item_type === 'product' ? item.unit_of_measurement : null,
            };

            if (itemToEdit) {
                await Item.update(itemToEdit.id, dataToSave);
                toast({ title: "Success", description: `${terminology?.finished || 'Item'} updated successfully.` });
            } else {
                await Item.create(dataToSave);
                toast({ title: "Success", description: `${terminology?.finished || 'Item'} created successfully.` });
            }
            
            // **FIX**: Check if onSave is a function before calling it
            if (typeof onSave === 'function') {
                onSave();
            }
        } catch (error) {
            console.error("Failed to save item:", error);
            toast({
                title: "Error",
                description: `Failed to save ${terminology?.finished?.toLowerCase() || 'item'}. ${error.message || ''}`,
                variant: "destructive"
            });
        }
    };

    // Smart labels based on terminology
    const getLabels = () => {
        const isHospitality = terminology?.items?.includes('Menu');
        const isManufacturing = terminology?.items?.includes('Manufacturing');

        return {
            itemType: isHospitality ? 'Menu Category' : isManufacturing ? 'Product Type' : 'Item Type',
            productLabel: isHospitality ? 'Menu Item' : isManufacturing ? 'Finished Good' : 'Product',
            serviceLabel: isHospitality ? 'Service' : isManufacturing ? 'Service' : 'Service',
            nameLabel: isHospitality ? (item.item_type === 'product' ? 'Dish Name' : 'Service Name') :
                      isManufacturing ? (item.item_type === 'product' ? 'Product Name' : 'Service Name') :
                      (item.item_type === 'product' ? 'Product Name' : 'Service Name'),
            costLabel: isHospitality ? 'Cost per Serving' : isManufacturing ? 'Production Cost' : 'Unit Cost',
            stockLabel: isHospitality ? 'Current Inventory' : isManufacturing ? 'Stock on Hand' : 'Current Stock',
            reorderLabel: isHospitality ? 'Minimum Stock Level' : isManufacturing ? 'Safety Stock Level' : 'Reorder Level'
        };
    };

    const labels = getLabels();

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle>{itemToEdit ? `Edit ${labels.nameLabel}` : `Create New ${labels.nameLabel}`}</CardTitle>
                <CardDescription>
                    {item.item_type === 'product' ?
                        `Add a new ${labels.productLabel.toLowerCase()} to your inventory` :
                        `Add a new ${labels.serviceLabel.toLowerCase()} you provide`
                    }
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <Label>{labels.itemType}</Label>
                        <Select value={item.item_type} onValueChange={value => handleChange('item_type', value)}>
                            <SelectTrigger className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="product">{labels.productLabel}</SelectItem>
                                <SelectItem value="service">{labels.serviceLabel}</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <Label htmlFor="item_name">{labels.nameLabel}</Label>
                            <Input
                                id="item_name"
                                value={item.item_name}
                                onChange={e => handleChange('item_name', e.target.value)}
                                required
                                placeholder={`Enter ${labels.nameLabel.toLowerCase()}`}
                            />
                        </div>
                        <div>
                            <Label htmlFor="unit_price">Selling Price (KES)</Label>
                            <Input
                                id="unit_price"
                                type="number"
                                step="0.01"
                                value={item.unit_price}
                                onChange={e => handleChange('unit_price', e.target.value)}
                                required
                                placeholder="0.00"
                            />
                        </div>
                    </div>

                    <div>
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                            id="description"
                            value={item.description}
                            onChange={e => handleChange('description', e.target.value)}
                            placeholder="Detailed description..."
                        />
                    </div>

                    {item.item_type === 'product' && (
                        <div className="space-y-6 p-6 neu-inset rounded-2xl">
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="is_trackable"
                                    checked={item.is_trackable}
                                    onCheckedChange={checked => handleChange('is_trackable', checked)}
                                />
                                <Label htmlFor="is_trackable" className="text-sm font-medium leading-none cursor-pointer">
                                    Track inventory for this {labels.productLabel.toLowerCase()}
                                </Label>
                            </div>

                            <div>
                                <Label>Base Unit of Measurement</Label>
                                <Select value={item.unit_of_measurement} onValueChange={value => handleChange('unit_of_measurement', value)}>
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Select a unit" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {unitsOfMeasurement.map(unit => (
                                            <SelectItem key={unit.value} value={unit.value}>{unit.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {item.is_trackable && (
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <div>
                                        <Label htmlFor="unit_cost">{labels.costLabel} (KES per {item.unit_of_measurement})</Label>
                                        <Input
                                            id="unit_cost"
                                            type="number"
                                            step="0.01"
                                            value={item.unit_cost}
                                            onChange={e => handleChange('unit_cost', e.target.value)}
                                            placeholder="0.00"
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="current_stock">{labels.stockLabel} (in {item.unit_of_measurement})</Label>
                                        <Input
                                            id="current_stock"
                                            type="number"
                                            step="any"
                                            value={item.current_stock}
                                            onChange={e => handleChange('current_stock', e.target.value)}
                                            placeholder="0"
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="reorder_level">{labels.reorderLabel} (in {item.unit_of_measurement})</Label>
                                        <Input
                                            id="reorder_level"
                                            type="number"
                                            step="any"
                                            value={item.reorder_level}
                                            onChange={e => handleChange('reorder_level', e.target.value)}
                                            placeholder="0"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    <div className="flex justify-end gap-2 pt-4">
                        <Button type="button" variant="outline" onClick={onCancel} className="neu-button">Cancel</Button>
                        <Button type="submit" className="neu-button-interactive">
                            {itemToEdit ? 'Save Changes' : `Create ${labels.nameLabel}`}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
