import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Package, TrendingUp, TrendingDown, Plus, Minus, RefreshCw } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { Item } from "@/api/entities";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

export default function AdvancedInventoryManagement({ items = [], onRefresh }) {
    const [stockMovements, setStockMovements] = useState([]);
    const [showAdjustmentModal, setShowAdjustmentModal] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [adjustmentData, setAdjustmentData] = useState({
        adjustment_type: 'increase',
        quantity: 0,
        reason: '',
        cost_per_unit: 0
    });
    const [costingMethod, setCostingMethod] = useState('average'); // FIFO, LIFO, Average
    const { toast } = useToast();

    // Filter inventory items only
    const inventoryItems = items.filter(item => item.item_type === 'inventory');

    // Calculate inventory metrics
    const inventoryMetrics = {
        totalValue: inventoryItems.reduce((sum, item) => sum + (item.current_stock * item.cost_price), 0),
        lowStockItems: inventoryItems.filter(item => item.current_stock <= item.reorder_point),
        outOfStockItems: inventoryItems.filter(item => item.current_stock === 0),
        totalItems: inventoryItems.length
    };

    const handleStockAdjustment = async () => {
        if (!selectedItem || !adjustmentData.quantity) return;

        try {
            const newStock = adjustmentData.adjustment_type === 'increase' 
                ? selectedItem.current_stock + adjustmentData.quantity
                : selectedItem.current_stock - adjustmentData.quantity;

            if (newStock < 0) {
                toast({
                    title: "Invalid Adjustment",
                    description: "Stock cannot be negative",
                    variant: "destructive"
                });
                return;
            }

            // Update item stock
            await Item.update(selectedItem.id, {
                ...selectedItem,
                current_stock: newStock,
                cost_price: adjustmentData.cost_per_unit || selectedItem.cost_price
            });

            // Record stock movement (you'd store this in a StockMovement entity)
            const movement = {
                item_id: selectedItem.id,
                movement_type: adjustmentData.adjustment_type,
                quantity: adjustmentData.quantity,
                reason: adjustmentData.reason,
                date: new Date().toISOString(),
                previous_stock: selectedItem.current_stock,
                new_stock: newStock
            };

            setStockMovements(prev => [movement, ...prev]);

            toast({
                title: "Stock Adjusted",
                description: `${selectedItem.item_name} stock updated successfully`
            });

            setShowAdjustmentModal(false);
            setSelectedItem(null);
            setAdjustmentData({ adjustment_type: 'increase', quantity: 0, reason: '', cost_per_unit: 0 });
            onRefresh();

        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to adjust stock",
                variant: "destructive"
            });
        }
    };

    const getStockStatus = (item) => {
        if (item.current_stock === 0) return { status: 'out-of-stock', color: 'bg-red-100 text-red-800' };
        if (item.current_stock <= item.reorder_point) return { status: 'low-stock', color: 'bg-orange-100 text-orange-800' };
        return { status: 'in-stock', color: 'bg-green-100 text-green-800' };
    };

    const calculateInventoryTurnover = (item) => {
        // Simplified calculation - in real app, you'd use sales data
        return (item.unit_price * 12) / (item.cost_price || 1);
    };

    return (
        <div className="space-y-6">
            {/* Inventory Dashboard */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="neu-card">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total Inventory Value</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-neu-text-primary">
                            KES {inventoryMetrics.totalValue.toLocaleString()}
                        </div>
                    </CardContent>
                </Card>

                <Card className="neu-card">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total Items</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-neu-text-primary">
                            {inventoryMetrics.totalItems}
                        </div>
                    </CardContent>
                </Card>

                <Card className="neu-card">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-orange-500" />
                            Low Stock Items
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-orange-600">
                            {inventoryMetrics.lowStockItems.length}
                        </div>
                    </CardContent>
                </Card>

                <Card className="neu-card">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                            <Package className="w-4 h-4 text-red-500" />
                            Out of Stock
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-red-600">
                            {inventoryMetrics.outOfStockItems.length}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Inventory Settings */}
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle>Inventory Settings</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center gap-4">
                        <Label>Costing Method:</Label>
                        <Select value={costingMethod} onValueChange={setCostingMethod}>
                            <SelectTrigger className="w-48">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="fifo">FIFO (First In, First Out)</SelectItem>
                                <SelectItem value="lifo">LIFO (Last In, First Out)</SelectItem>
                                <SelectItem value="average">Weighted Average Cost</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </CardContent>
            </Card>

            {/* Inventory Items Table */}
            <Card className="neu-card">
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle>Inventory Items</CardTitle>
                        <Button onClick={onRefresh} variant="outline" size="sm">
                            <RefreshCw className="w-4 h-4 mr-2" />
                            Refresh
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Item Name</TableHead>
                                <TableHead>Current Stock</TableHead>
                                <TableHead>Reorder Point</TableHead>
                                <TableHead>Cost Price</TableHead>
                                <TableHead>Total Value</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Turnover</TableHead>
                                <TableHead>Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {inventoryItems.map((item) => {
                                const stockStatus = getStockStatus(item);
                                const turnover = calculateInventoryTurnover(item);
                                const totalValue = item.current_stock * item.cost_price;

                                return (
                                    <TableRow key={item.id}>
                                        <TableCell className="font-medium">{item.item_name}</TableCell>
                                        <TableCell>{item.current_stock}</TableCell>
                                        <TableCell>{item.reorder_point}</TableCell>
                                        <TableCell>KES {item.cost_price?.toFixed(2) || '0.00'}</TableCell>
                                        <TableCell>KES {totalValue.toFixed(2)}</TableCell>
                                        <TableCell>
                                            <Badge className={stockStatus.color}>
                                                {stockStatus.status.replace('-', ' ')}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-1">
                                                {turnover > 6 ? (
                                                    <TrendingUp className="w-4 h-4 text-green-500" />
                                                ) : (
                                                    <TrendingDown className="w-4 h-4 text-red-500" />
                                                )}
                                                {turnover.toFixed(1)}x
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => {
                                                    setSelectedItem(item);
                                                    setShowAdjustmentModal(true);
                                                }}
                                            >
                                                Adjust Stock
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Stock Adjustment Modal */}
            <Dialog open={showAdjustmentModal} onOpenChange={setShowAdjustmentModal}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            Adjust Stock - {selectedItem?.item_name}
                        </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div>
                            <Label>Current Stock: {selectedItem?.current_stock}</Label>
                        </div>
                        
                        <div>
                            <Label>Adjustment Type</Label>
                            <Select 
                                value={adjustmentData.adjustment_type} 
                                onValueChange={(value) => setAdjustmentData(prev => ({...prev, adjustment_type: value}))}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="increase">
                                        <div className="flex items-center gap-2">
                                            <Plus className="w-4 h-4" />
                                            Increase Stock
                                        </div>
                                    </SelectItem>
                                    <SelectItem value="decrease">
                                        <div className="flex items-center gap-2">
                                            <Minus className="w-4 h-4" />
                                            Decrease Stock
                                        </div>
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div>
                            <Label>Quantity</Label>
                            <Input
                                type="number"
                                value={adjustmentData.quantity}
                                onChange={(e) => setAdjustmentData(prev => ({...prev, quantity: parseInt(e.target.value) || 0}))}
                                placeholder="Enter quantity"
                            />
                        </div>

                        <div>
                            <Label>Cost per Unit (optional)</Label>
                            <Input
                                type="number"
                                step="0.01"
                                value={adjustmentData.cost_per_unit}
                                onChange={(e) => setAdjustmentData(prev => ({...prev, cost_per_unit: parseFloat(e.target.value) || 0}))}
                                placeholder="Enter new cost price"
                            />
                        </div>

                        <div>
                            <Label>Reason for Adjustment</Label>
                            <Textarea
                                value={adjustmentData.reason}
                                onChange={(e) => setAdjustmentData(prev => ({...prev, reason: e.target.value}))}
                                placeholder="Why are you adjusting this stock?"
                            />
                        </div>

                        <div className="text-sm text-gray-600">
                            New Stock Level: {selectedItem?.current_stock + (
                                adjustmentData.adjustment_type === 'increase' 
                                    ? adjustmentData.quantity 
                                    : -adjustmentData.quantity
                            )}
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowAdjustmentModal(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleStockAdjustment} disabled={!adjustmentData.quantity}>
                            Apply Adjustment
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}