
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Edit, Trash2, MoreHorizontal, Package, AlertTriangle } from 'lucide-react';
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from '@/components/ui/use-toast';
import { Item } from '@/api/entities';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Alert,
    AlertDescription,
    AlertTitle,
} from "@/components/ui/alert";


export default function ItemList({ items = [], isLoading, onEditItem, onRefresh, terminology }) {
    const [searchTerm, setSearchTerm] = useState("");
    const { toast } = useToast();

    const filteredItems = items.filter(item =>
        (item.item_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.description || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleDelete = async (itemId) => {
        try {
            await Item.delete(itemId);
            toast({ title: "Success", description: "Item deleted successfully." });
            onRefresh();
        } catch (error) {
            console.error("Delete error:", error);
            toast({ title: "Error", description: "Failed to delete item.", variant: "destructive" });
        }
    };
    
    const getUnitLabel = (unitValue) => {
        const units = {
            "piece": "Piece(s)", "kg": "kg", "g": "g", "mg": "mg", "l": "l", "ml": "ml", "m": "m", "cm": "cm", "sq_m": "sq m",
            "pack": "Pack(s)", "box": "Box(es)", "carton": "Carton(s)", "dozen": "Dozen(s)"
        };
        return units[unitValue] || unitValue;
    };

    // Smart labels based on business type
    const getColumnLabels = () => {
        const isHospitality = terminology?.items?.includes('Menu');
        const isManufacturing = terminology?.items?.includes('Manufacturing');
        
        return {
            itemName: isHospitality ? 'Menu Item' : isManufacturing ? 'Product' : 'Item Name',
            stockStatus: isHospitality ? 'Availability' : isManufacturing ? 'Stock Status' : 'Stock Status',
            currentStock: isHospitality ? 'Available' : isManufacturing ? 'On Hand' : 'Current Stock'
        };
    };

    const labels = getColumnLabels();

    // Check for low stock items
    const lowStockItems = items.filter(item => 
        item.item_type === 'product' && // Only products can have stock
        item.is_trackable && 
        item.current_stock !== undefined && 
        item.reorder_level !== undefined && 
        item.current_stock <= item.reorder_level &&
        item.current_stock > 0 // Only show if stock is above 0 but low
    );

    const outOfStockItems = items.filter(item => 
        item.item_type === 'product' &&
        item.is_trackable &&
        item.current_stock === 0
    );


    // Prevent negative stock sales - this function is provided but not directly used in the render.
    // It implies a future use case for selling items. Keeping it as per outline.
    const canSellItem = (item, quantity = 1) => {
        if (!item.is_trackable) return true; // Services can always be sold
        return (item.current_stock || 0) >= quantity;
    };

    const getStockStatus = (item) => {
        if (!item.is_trackable || item.item_type === 'service') return null; // Services or non-trackable products don't have a stock status
        
        const stock = item.current_stock || 0;
        const reorderLevel = item.reorder_level || 0;
        
        if (stock === 0) {
            return { status: 'out-of-stock', message: 'Out of Stock', color: 'red' };
        } else if (stock <= reorderLevel) {
            return { status: 'low-stock', message: 'Low Stock', color: 'orange' };
        } else {
            return { status: 'in-stock', message: 'In Stock', color: 'green' };
        }
    };


    return (
        <div className="space-y-6">
            {/* Low Stock Alert */}
            {(lowStockItems.length > 0 || outOfStockItems.length > 0) && (
                <Alert className="border-orange-200 bg-orange-50">
                    <AlertTriangle className="h-4 w-4 text-orange-600" />
                    <AlertTitle className="text-orange-800">Inventory Alert</AlertTitle>
                    <AlertDescription className="text-orange-700">
                        {lowStockItems.length > 0 && (
                            <>
                                <p>{lowStockItems.length} item(s) are running low on stock and need restocking:</p>
                                <ul className="mt-2 ml-4 list-disc">
                                    {lowStockItems.map(item => (
                                        <li key={`low-${item.id}`}>
                                            <strong>{item.item_name}</strong> - Current: {item.current_stock} {getUnitLabel(item.unit_of_measurement)}, Reorder at: {item.reorder_level} {getUnitLabel(item.unit_of_measurement)}
                                        </li>
                                    ))}
                                </ul>
                            </>
                        )}
                        {outOfStockItems.length > 0 && (
                            <>
                                {lowStockItems.length > 0 && <br />}
                                <p>{outOfStockItems.length} item(s) are out of stock:</p>
                                <ul className="mt-2 ml-4 list-disc">
                                    {outOfStockItems.map(item => (
                                        <li key={`out-${item.id}`}>
                                            <strong>{item.item_name}</strong>
                                        </li>
                                    ))}
                                </ul>
                            </>
                        )}
                    </AlertDescription>
                </Alert>
            )}

            {/* Items Table with Smart Labels */}
            <Card className="bg-white/90 backdrop-blur-sm border-0 shadow-xl neu-card">
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle className="text-xl font-bold text-slate-800">
                            Your {terminology?.items || 'Items'}
                        </CardTitle>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                            <Input
                                placeholder={`Search ${terminology?.items?.toLowerCase() || 'items'}...`}
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10 w-64"
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    {isLoading ? (
                        <div className="space-y-3 p-6"> {/* Added padding for skeleton */}
                            {Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>{labels.itemName}</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead>Price (KES)</TableHead>
                                    <TableHead>{labels.stockStatus}</TableHead>
                                    <TableHead>{labels.currentStock}</TableHead>
                                    <TableHead>Reorder Level</TableHead>
                                    <TableHead className="w-[100px] text-center">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredItems.map(item => {
                                    const stockStatus = getStockStatus(item);
                                    
                                    return (
                                        <TableRow key={item.id}>
                                            <TableCell className="font-medium">{item.item_name}</TableCell>
                                            <TableCell>
                                                <Badge variant={item.item_type === 'product' ? 'default' : 'outline'} className="capitalize">
                                                    {item.item_type}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>KES {(item.unit_price || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                                            <TableCell>
                                                {stockStatus ? (
                                                    <Badge 
                                                        variant="outline" 
                                                        className={`
                                                            ${stockStatus.color === 'red' ? 'text-red-600 border-red-200 bg-red-50' : ''}
                                                            ${stockStatus.color === 'orange' ? 'text-orange-600 border-orange-200 bg-orange-50' : ''}
                                                            ${stockStatus.color === 'green' ? 'text-green-600 border-green-200 bg-green-50' : ''}
                                                        `}
                                                    >
                                                        {stockStatus.message}
                                                    </Badge>
                                                ) : (
                                                    <span className="text-gray-500">N/A</span>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                {item.is_trackable && item.item_type === 'product' ? `${item.current_stock || 0} ${getUnitLabel(item.unit_of_measurement)}` : 'N/A'}
                                            </TableCell>
                                            <TableCell>
                                                {item.is_trackable && item.item_type === 'product' ? `${item.reorder_level || 0} ${getUnitLabel(item.unit_of_measurement)}` : 'N/A'}
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon">
                                                            <MoreHorizontal className="w-4 h-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem onClick={() => onEditItem(item)}>
                                                            <Edit className="w-4 h-4 mr-2" />
                                                            Edit
                                                        </DropdownMenuItem>
                                                        {item.is_trackable && item.item_type === 'product' && (
                                                            <>
                                                                <DropdownMenuSeparator />
                                                                <DropdownMenuItem>
                                                                    <Package className="w-4 h-4 mr-2" />
                                                                    Adjust Stock
                                                                </DropdownMenuItem>
                                                            </>
                                                        )}
                                                        <DropdownMenuSeparator />
                                                        <AlertDialog>
                                                            <AlertDialogTrigger asChild>
                                                                <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-red-600 focus:bg-red-50"> {/* Prevent menu close on trigger */}
                                                                    <Trash2 className="w-4 h-4 mr-2" />
                                                                    Delete
                                                                </DropdownMenuItem>
                                                            </AlertDialogTrigger>
                                                            <AlertDialogContent>
                                                                <AlertDialogHeader>
                                                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                                    <AlertDialogDescription>
                                                                        This will permanently delete "{item.item_name}". This action cannot be undone.
                                                                    </AlertDialogDescription>
                                                                </AlertDialogHeader>
                                                                <AlertDialogFooter>
                                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                    <AlertDialogAction onClick={() => handleDelete(item.id)} className="bg-red-600 hover:bg-red-700">
                                                                        Delete
                                                                    </AlertDialogAction>
                                                                </AlertDialogFooter>
                                                            </AlertDialogContent>
                                                        </AlertDialog>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    )}
                     {filteredItems.length === 0 && !isLoading && (
                        <div className="text-center py-10 text-slate-500">
                            <p>No {terminology?.items?.toLowerCase() || 'items'} found.</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
