import React, { useState, useEffect, useCallback } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Trash2, Package } from 'lucide-react';
import { Item } from '@/api/entities';
import { User } from '@/api/entities';
import { useToast } from '@/components/ui/use-toast';

export default function ItemsTab({ onAddItem }) {
    const [items, setItems] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const { toast } = useToast();

    const [formData, setFormData] = useState({
        item_name: '',
        description: '',
        unit_price: '',
        item_type: 'service',
        is_trackable: false,
        current_stock: 0,
        cost_price: 0,
        reorder_point: 0
    });

    const loadItems = useCallback(async () => {
        try {
            setIsLoading(true);
            const user = await User.me();
            const fetchedItems = await Item.filter({ company_id: user.company_id });
            setItems(fetchedItems || []);
        } catch (error) {
            console.error('Error loading items:', error);
            toast({
                title: "Error",
                description: "Failed to load items.",
                variant: "destructive"
            });
        } finally {
            setIsLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        loadItems();
    }, [loadItems]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.item_name || !formData.unit_price) {
            toast({
                title: "Validation Error",
                description: "Please fill in item name and price.",
                variant: "destructive"
            });
            return;
        }

        try {
            const user = await User.me();
            const itemData = {
                ...formData,
                company_id: user.company_id,
                unit_price: parseFloat(formData.unit_price),
                cost_price: parseFloat(formData.cost_price) || 0,
                current_stock: parseInt(formData.current_stock) || 0,
                reorder_point: parseInt(formData.reorder_point) || 0
            };

            if (editingItem) {
                await Item.update(editingItem.id, itemData);
                toast({
                    title: "Success",
                    description: "Item updated successfully."
                });
            } else {
                await Item.create(itemData);
                toast({
                    title: "Success", 
                    description: "Item created successfully."
                });
            }

            setShowForm(false);
            setEditingItem(null);
            resetForm();
            loadItems();
        } catch (error) {
            console.error('Error saving item:', error);
            toast({
                title: "Error",
                description: "Failed to save item.",
                variant: "destructive"
            });
        }
    };

    const handleEdit = (item) => {
        setEditingItem(item);
        setFormData({
            item_name: item.item_name,
            description: item.description || '',
            unit_price: item.unit_price.toString(),
            item_type: item.item_type || 'service',
            is_trackable: item.is_trackable || false,
            current_stock: item.current_stock || 0,
            cost_price: item.cost_price || 0,
            reorder_point: item.reorder_point || 0
        });
        setShowForm(true);
    };

    const handleDelete = async (item) => {
        if (!confirm(`Are you sure you want to delete "${item.item_name}"?`)) return;

        try {
            await Item.delete(item.id);
            toast({
                title: "Success",
                description: "Item deleted successfully."
            });
            loadItems();
        } catch (error) {
            console.error('Error deleting item:', error);
            toast({
                title: "Error", 
                description: "Failed to delete item.",
                variant: "destructive"
            });
        }
    };

    const resetForm = () => {
        setFormData({
            item_name: '',
            description: '',
            unit_price: '',
            item_type: 'service',
            is_trackable: false,
            current_stock: 0,
            cost_price: 0,
            reorder_point: 0
        });
    };

    const filteredItems = items.filter(item =>
        item.item_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.description?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Function for invoice to use items - FIXED: No description auto-fill
    const handleAddToInvoice = (item) => {
        if (onAddItem) {
            // Only pass item ID and name, NOT description
            onAddItem({
                item_id: item.id,
                item_name: item.item_name,
                description: '', // Always empty for user input
                quantity: 1,
                unit_price: item.unit_price,
                total: item.unit_price
            });
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h3 className="text-lg font-semibold text-neu-text-primary">Items & Services</h3>
                    <p className="text-sm text-neu-text-secondary">Manage your products and services</p>
                </div>
                <Dialog open={showForm} onOpenChange={setShowForm}>
                    <DialogTrigger asChild>
                        <Button onClick={() => {resetForm(); setEditingItem(null);}} className="neu-button-interactive">
                            <Plus className="w-4 h-4 mr-2" />
                            Add Item
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="neu-card border-none max-w-md">
                        <DialogHeader>
                            <DialogTitle>{editingItem ? 'Edit Item' : 'Add New Item'}</DialogTitle>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <Label htmlFor="item_name">Item Name *</Label>
                                <Input
                                    id="item_name"
                                    value={formData.item_name}
                                    onChange={(e) => setFormData({...formData, item_name: e.target.value})}
                                    className="neu-inset border-0"
                                    placeholder="Enter item name"
                                />
                            </div>

                            <div>
                                <Label htmlFor="description">Description</Label>
                                <Input
                                    id="description"
                                    value={formData.description}
                                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                                    className="neu-inset border-0"
                                    placeholder="Item description"
                                />
                            </div>

                            <div>
                                <Label htmlFor="item_type">Type</Label>
                                <Select value={formData.item_type} onValueChange={(value) => setFormData({...formData, item_type: value})}>
                                    <SelectTrigger className="neu-button border-0">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent className="neu-card border-none">
                                        <SelectItem value="service">Service</SelectItem>
                                        <SelectItem value="inventory">Inventory Item</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div>
                                <Label htmlFor="unit_price">Unit Price (KES) *</Label>
                                <Input
                                    id="unit_price"
                                    type="number"
                                    step="0.01"
                                    value={formData.unit_price}
                                    onChange={(e) => setFormData({...formData, unit_price: e.target.value})}
                                    className="neu-inset border-0"
                                    placeholder="0.00"
                                />
                            </div>

                            {formData.item_type === 'inventory' && (
                                <>
                                    <div>
                                        <Label htmlFor="cost_price">Cost Price (KES)</Label>
                                        <Input
                                            id="cost_price"
                                            type="number"
                                            step="0.01"
                                            value={formData.cost_price}
                                            onChange={(e) => setFormData({...formData, cost_price: parseFloat(e.target.value) || 0})}
                                            className="neu-inset border-0"
                                            placeholder="0.00"
                                        />
                                    </div>

                                    <div>
                                        <Label htmlFor="current_stock">Current Stock</Label>
                                        <Input
                                            id="current_stock"
                                            type="number"
                                            value={formData.current_stock}
                                            onChange={(e) => setFormData({...formData, current_stock: parseInt(e.target.value) || 0})}
                                            className="neu-inset border-0"
                                            placeholder="0"
                                        />
                                    </div>

                                    <div>
                                        <Label htmlFor="reorder_point">Reorder Point</Label>
                                        <Input
                                            id="reorder_point"
                                            type="number"
                                            value={formData.reorder_point}
                                            onChange={(e) => setFormData({...formData, reorder_point: parseInt(e.target.value) || 0})}
                                            className="neu-inset border-0"
                                            placeholder="0"
                                        />
                                    </div>
                                </>
                            )}

                            <div className="flex justify-end gap-2 pt-4">
                                <Button 
                                    type="button" 
                                    variant="outline" 
                                    onClick={() => {setShowForm(false); resetForm(); setEditingItem(null);}}
                                    className="neu-button"
                                >
                                    Cancel
                                </Button>
                                <Button type="submit" className="neu-button-interactive">
                                    {editingItem ? 'Update' : 'Create'}
                                </Button>
                            </div>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            <div>
                <Input
                    placeholder="Search items..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="neu-inset border-0 max-w-sm"
                />
            </div>

            <Card className="neu-card">
                <CardContent className="p-0">
                    <div className="neu-inset rounded-2xl m-4">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Item Name</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead>Price (KES)</TableHead>
                                    <TableHead>Stock</TableHead>
                                    <TableHead>Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading ? (
                                    <TableRow>
                                        <TableCell colSpan="5" className="text-center py-4">Loading...</TableCell>
                                    </TableRow>
                                ) : filteredItems.length > 0 ? (
                                    filteredItems.map((item) => (
                                        <TableRow key={item.id}>
                                            <TableCell>
                                                <div>
                                                    <p className="font-medium text-neu-text-primary">{item.item_name}</p>
                                                    {item.description && (
                                                        <p className="text-sm text-neu-text-secondary">{item.description}</p>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={item.item_type === 'inventory' ? 'default' : 'secondary'}>
                                                    {item.item_type === 'inventory' ? 'Inventory' : 'Service'}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                {parseFloat(item.unit_price).toLocaleString()}
                                            </TableCell>
                                            <TableCell>
                                                {item.item_type === 'inventory' ? (
                                                    <span className={item.current_stock <= item.reorder_point ? 'text-red-600' : 'text-neu-text-primary'}>
                                                        {item.current_stock || 0}
                                                    </span>
                                                ) : '-'}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex gap-2">
                                                    {onAddItem && (
                                                        <Button
                                                            size="sm"
                                                            onClick={() => handleAddToInvoice(item)}
                                                            className="neu-button text-xs"
                                                        >
                                                            Add to Invoice
                                                        </Button>
                                                    )}
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleEdit(item)}
                                                        className="neu-button"
                                                    >
                                                        <Edit className="w-3 h-3" />
                                                    </Button>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleDelete(item)}
                                                        className="neu-button text-red-600"
                                                    >
                                                        <Trash2 className="w-3 h-3" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan="5" className="text-center py-8 text-neu-text-secondary">
                                            <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                            No items found. Create your first item to get started.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}