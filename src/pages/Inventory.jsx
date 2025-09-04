import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useToast } from '@/components/ui/use-toast';
import { Button } from "@/components/ui/button";
import { Package, TrendingUp, AlertTriangle, Plus } from 'lucide-react';
import DataService from '../components/services/DataService';
import AdvancedInventoryManagement from '../components/inventory/AdvancedInventoryManagement';
import InventoryItemForm from '../components/inventory/InventoryItemForm';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PermissionGuard, usePermissions } from '../components/utils/PermissionGuard';

export default function InventoryPage() {
    const [data, setData] = useState({
        inventoryItems: [],
        serviceItems: [],
        suppliers: [],
        purchaseOrders: [],
    });
    const [isLoading, setIsLoading] = useState(true);
    const [showItemForm, setShowItemForm] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const { toast } = useToast();
    const { userRole } = usePermissions();

    const loadInventoryData = useCallback(async () => {
        setIsLoading(true);
        const result = await DataService.loadInventoryData();
        if (result.success) {
            setData(result);
        } else {
            toast({
                title: "Error",
                description: result.error?.message || "Failed to load inventory data.",
                variant: "destructive",
            });
        }
        setIsLoading(false);
    }, [toast]);

    useEffect(() => {
        loadInventoryData();
    }, [loadInventoryData]);

    const handleCreateItem = () => {
        setEditingItem(null);
        setShowItemForm(true);
    };
    
    const handleEditItem = (item) => {
        setEditingItem(item);
        setShowItemForm(true);
    };

    const handleFormClose = () => {
        setShowItemForm(false);
        setEditingItem(null);
    };

    const handleFormSuccess = () => {
        handleFormClose();
        loadInventoryData();
    };

    return (
        <div className="min-h-screen bg-neu-base p-6">
            <div className="max-w-7xl mx-auto space-y-6">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="neu-card p-8"
                >
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                        <div className="flex items-center gap-4">
                            <div className="w-16 h-16 neu-button rounded-3xl flex items-center justify-center">
                                <Package className="w-8 h-8 text-neu-accent" />
                            </div>
                            <div>
                                <h1 className="text-4xl font-bold text-neu-text-primary">Inventory Management</h1>
                                <p className="text-neu-text-secondary text-lg mt-2">
                                    Advanced inventory tracking with real-time stock levels and automated reorder alerts.
                                </p>
                            </div>
                        </div>
                        <PermissionGuard module="inventory" action="create" userRole={userRole}>
                            <Button 
                                onClick={handleCreateItem} 
                                className="neu-button-interactive px-6 py-4 rounded-2xl font-medium"
                            >
                                <Plus className="w-5 h-5 mr-2" />
                                Add Inventory Item
                            </Button>
                        </PermissionGuard>
                    </div>
                </motion.div>

                {/* Main Content */}
                <div className="neu-card p-6">
                    <Tabs defaultValue="inventory" className="w-full">
                        <TabsList className="grid w-full grid-cols-2 neu-inset rounded-2xl p-2">
                            <TabsTrigger 
                                value="inventory" 
                                className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all"
                            >
                                <Package className="w-4 h-4 mr-2"/>
                                Physical Inventory
                            </TabsTrigger>
                            <TabsTrigger 
                                value="analytics" 
                                className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all"
                            >
                                <TrendingUp className="w-4 h-4 mr-2"/>
                                Analytics & Reports
                            </TabsTrigger>
                        </TabsList>

                        <div className="mt-6">
                            <TabsContent value="inventory">
                                <PermissionGuard module="inventory" action="read" userRole={userRole}>
                                    <AdvancedInventoryManagement 
                                        items={data.inventoryItems || []} 
                                        onRefresh={loadInventoryData}
                                    />
                                </PermissionGuard>
                            </TabsContent>
                            
                            <TabsContent value="analytics">
                                <div className="text-center py-16">
                                    <TrendingUp className="mx-auto h-12 w-12 text-neu-text-secondary" />
                                    <h3 className="mt-2 text-lg font-medium text-neu-text-primary">
                                        Inventory Analytics
                                    </h3>
                                    <p className="mt-1 text-sm text-neu-text-secondary">
                                        Advanced inventory analytics and forecasting coming soon.
                                    </p>
                                </div>
                            </TabsContent>
                        </div>
                    </Tabs>
                </div>

                {/* Item Form Modal */}
                {showItemForm && (
                    <InventoryItemForm
                        item={editingItem}
                        isOpen={showItemForm}
                        onClose={handleFormClose}
                        onSuccess={handleFormSuccess}
                        suppliers={data.suppliers || []}
                    />
                )}
            </div>
        </div>
    );
}