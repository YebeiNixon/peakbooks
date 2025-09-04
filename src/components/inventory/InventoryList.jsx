import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Package, Upload, Edit, Trash2, AlertTriangle } from 'lucide-react';
import { Item } from '@/api/entities';
import { User } from '@/api/entities';
import { useToast } from '@/components/ui/use-toast';
import InventoryItemForm from './InventoryItemForm';
import BulkInventoryUploader from './BulkInventoryUploader';

export default function InventoryList() {
    const [items, setItems] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterType, setFilterType] = useState('all');
    const [showForm, setShowForm] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const { toast } = useToast();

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
                description: "Failed to load inventory items.",
                variant: "destructive"
            });
        } finally {
            setIsLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        loadItems();
    }, [loadItems]);

    const handleEdit = (item) => {
        setEditingItem(item);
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

    const filteredItems = items.filter(item => {
        const matchesSearch = item.item_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                             item.description?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesType = filterType === 'all' || item.item_type === filterType;
        return matchesSearch && matchesType;
    });

    const lowStockItems = items.filter(item => 
        item.item_type === 'inventory' && 
        item.current_stock <= item.reorder_point
    );

    if (showForm) {
        return (
            <InventoryItemForm
                item={editingItem}
                onSave={loadItems}
                onCancel={() => {
                    setShowForm(false);
                    setEditingItem(null);
                }}
            />
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-neu-text-primary">Inventory Management</h2>
                    <p className="text-neu-text-secondary">Manage your products and services</p>
                </div>
                <Button
                    onClick={() => setShowForm(true)}
                    className="neu-button-interactive"
                >
                    <Package className="w-4 h-4 mr-2" />
                    Add Item
                </Button>
            </div>

            {lowStockItems.length > 0 && (
                <Card className="border-orange-200 bg-orange-50">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-orange-800">
                            <AlertTriangle className="w-5 h-5" />
                            Low Stock Alert
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-orange-700 mb-2">
                            {lowStockItems.length} item{lowStockItems.length !== 1 ? 's' : ''} running low on stock:
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {lowStockItems.map(item => (
                                <Badge key={item.id} variant="outline" className="text-orange-800 border-orange-300">
                                    {item.item_name} ({item.current_stock} left)
                                </Badge>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}

            <Tabs defaultValue="items" className="space-y-6">
                <TabsList className="neu-inset p-1 rounded-2xl">
                    <TabsTrigger value="items" className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl px-6 py-2">
                        Items List
                    </TabsTrigger>
                    <TabsTrigger value="bulk-upload" className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl px-6 py-2">
                        Bulk Upload
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="items" className="space-y-6">
                    <div className="flex gap-4">
                        <Input
                            placeholder="Search items..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="neu-inset border-0 max-w-sm"
                        />
                        <select
                            value={filterType}
                            onChange={(e) => setFilterType(e.target.value)}
                            className="neu-button border-0 rounded-xl px-3"
                        >
                            <option value="all">All Types</option>
                            <option value="inventory">Inventory</option>
                            <option value="service">Service</option>
                        </select>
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
                                            <TableHead>Cost (KES)</TableHead>
                                            <TableHead>Stock</TableHead>
                                            <TableHead>Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {isLoading ? (
                                            <TableRow>
                                                <TableCell colSpan="6" className="text-center py-4">Loading...</TableCell>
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
                                                        {parseFloat(item.unit_price || 0).toLocaleString()}
                                                    </TableCell>
                                                    <TableCell>
                                                        {item.item_type === 'inventory' ? parseFloat(item.cost_price || 0).toLocaleString() : '-'}
                                                    </TableCell>
                                                    <TableCell>
                                                        {item.item_type === 'inventory' ? (
                                                            <span className={item.current_stock <= item.reorder_point ? 'text-red-600 font-bold' : 'text-neu-text-primary'}>
                                                                {item.current_stock || 0}
                                                                {item.reorder_point > 0 && (
                                                                    <span className="text-xs text-neu-text-secondary ml-1">
                                                                        (min: {item.reorder_point})
                                                                    </span>
                                                                )}
                                                            </span>
                                                        ) : '-'}
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex gap-2">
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
                                                <TableCell colSpan="6" className="text-center py-8 text-neu-text-secondary">
                                                    <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                                    No items found. Add your first item to get started.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="bulk-upload">
                    <BulkInventoryUploader onUploadComplete={loadItems} />
                </TabsContent>
            </Tabs>
        </div>
    );
}