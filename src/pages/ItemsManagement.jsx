import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Package, Plus, AlertCircle, Factory, UtensilsCrossed, Wrench } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { CompanyProfile } from '@/api/entities';
import { User } from '@/api/entities';

import DataService from '../components/services/DataService';
import ItemList from '../components/inventory/ItemList';
import ItemForm from '../components/inventory/ItemForm';
import RecipeManagement from '../components/inventory/RecipeManagement';

// Smart terminology based on business sector
const getTerminology = (businessSector) => {
    const terminologies = {
        hospitality: {
            items: "Menu Items & Ingredients",
            recipes: "Recipes",
            production: "Kitchen Production",
            finished: "Dishes",
            raw: "Ingredients",
            icon: UtensilsCrossed,
            color: "text-orange-600"
        },
        manufacturing: {
            items: "Products & Raw Materials", 
            recipes: "Bill of Materials (BOM)",
            production: "Manufacturing Orders",
            finished: "Finished Goods",
            raw: "Raw Materials",
            icon: Factory,
            color: "text-blue-600"
        },
        construction: {
            items: "Materials & Equipment",
            recipes: "Project Specifications",
            production: "Project Execution", 
            finished: "Completed Projects",
            raw: "Construction Materials",
            icon: Wrench,
            color: "text-yellow-600"
        },
        default: {
            items: "Items & Products",
            recipes: "Recipes/BOM",
            production: "Production Runs",
            finished: "Finished Products",
            raw: "Raw Materials",
            icon: Package,
            color: "text-purple-600"
        }
    };

    return terminologies[businessSector] || terminologies.default;
};

export default function ItemsManagementPage() {
    const [data, setData] = useState({
        items: [],
        suppliers: [],
        companyProfile: null
    });
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState('items');
    const [showItemForm, setShowItemForm] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [terminology, setTerminology] = useState(getTerminology('default'));
    const { toast } = useToast();

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const user = await User.me();
            const companyProfiles = await CompanyProfile.filter({ created_by: user.email });
            const companyProfile = companyProfiles.length > 0 ? companyProfiles[0] : null;
            
            // Set terminology based on business sector
            if (companyProfile?.business_sector) {
                setTerminology(getTerminology(companyProfile.business_sector));
            }

            const result = await DataService.loadInventoryData();
            if (result.success) {
                setData({
                    items: result.items || [],
                    suppliers: result.suppliers || [],
                    companyProfile
                });
            } else {
                throw new Error(result.error?.message || 'Failed to load items data.');
            }
        } catch (err) {
            console.error('Error loading items data:', err);
            setError(err.message);
            toast({
                title: 'Error Loading Items',
                description: err.message,
                variant: 'destructive',
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleCreateItem = () => {
        setEditingItem(null);
        setShowItemForm(true);
    };

    const handleEditItem = (item) => {
        setEditingItem(item);
        setShowItemForm(true);
    };

    const handleItemFormClose = () => {
        setShowItemForm(false);
        setEditingItem(null);
    };

    const handleItemFormSuccess = () => {
        setShowItemForm(false);
        setEditingItem(null);
        loadData(); // Refresh the items list
        toast({
            title: "Success",
            description: editingItem ? "Item updated successfully." : "Item created successfully.",
        });
    };

    if (error) {
        return (
            <div className="min-h-screen bg-neu-base flex items-center justify-center">
                <Card className="neu-card p-8 max-w-md">
                    <div className="text-center">
                        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                        <h2 className="text-xl font-bold text-neu-text-primary mb-2">Error Loading Items</h2>
                        <p className="text-neu-text-secondary mb-4">{error}</p>
                        <Button onClick={loadData} className="neu-button-interactive">
                            Try Again
                        </Button>
                    </div>
                </Card>
            </div>
        );
    }

    if (showItemForm) {
        return (
            <div className="p-4 sm:p-6 lg:p-8">
                <ItemForm 
                    itemToEdit={editingItem}
                    suppliers={data.suppliers || []}
                    terminology={terminology}
                    onSave={handleItemFormSuccess}
                    onCancel={handleItemFormClose}
                />
            </div>
        );
    }

    const IconComponent = terminology.icon;

    return (
        <div className="min-h-screen bg-neu-base">
            <div className="p-4 sm:p-6 lg:p-8">
                <div className="max-w-screen-2xl mx-auto space-y-8">
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="neu-card p-8"
                    >
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                            <div className="flex items-center gap-4">
                                <div className="w-16 h-16 neu-button rounded-3xl flex items-center justify-center">
                                    <IconComponent className={`w-8 h-8 ${terminology.color}`} />
                                </div>
                                <div>
                                    <h1 className="text-4xl font-bold text-neu-text-primary">{terminology.items}</h1>
                                    <p className="text-neu-text-secondary text-lg mt-2">
                                        Manage your {terminology.raw.toLowerCase()} and {terminology.finished.toLowerCase()}.
                                    </p>
                                    {data.companyProfile?.business_sector && (
                                        <p className="text-sm text-neu-accent mt-1">
                                            Optimized for {data.companyProfile.business_sector.replace('_', ' ')} businesses
                                        </p>
                                    )}
                                </div>
                            </div>
                            <Button 
                                onClick={handleCreateItem} 
                                className="neu-button-interactive px-6 py-4 rounded-2xl font-medium transition-all duration-200"
                            >
                                <Plus className="w-5 h-5 mr-2" />
                                Add Item
                            </Button>
                        </div>
                    </motion.div>
                    
                    <div className="neu-card p-2">
                        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                            <TabsList className="grid w-full grid-cols-2 neu-inset rounded-2xl p-2">
                                <TabsTrigger value="items" className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all">
                                    <Package className="w-4 h-4 mr-2"/>
                                    {terminology.items}
                                </TabsTrigger>
                                <TabsTrigger value="recipes" className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all">
                                    <IconComponent className="w-4 h-4 mr-2"/>
                                    {terminology.recipes}
                                </TabsTrigger>
                            </TabsList>

                            <div className="mt-6">
                                <TabsContent value="items">
                                    <ItemList
                                        items={data.items || []}
                                        onEdit={handleEditItem}
                                        onRefresh={loadData}
                                        isLoading={isLoading}
                                        terminology={terminology}
                                    />
                                </TabsContent>
                                <TabsContent value="recipes">
                                    <RecipeManagement
                                        items={data.items || []}
                                        onRefresh={loadData}
                                        isLoading={isLoading}
                                        terminology={terminology}
                                    />
                                </TabsContent>
                            </div>
                        </Tabs>
                    </div>
                </div>
            </div>
        </div>
    );
}