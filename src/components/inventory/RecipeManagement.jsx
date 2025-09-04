import React, { useState, useEffect } from 'react';
import { Recipe } from '@/api/entities';
import { Item } from '@/api/entities';
import { User } from '@/api/entities';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from '@/components/ui/use-toast';
import { Plus, Edit, Trash2, ChefHat, Calculator, Clock, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';

import RecipeForm from './RecipeForm';
import ProductionRunForm from './ProductionRunForm';

export default function RecipeManagement() {
    const [recipes, setRecipes] = useState([]);
    const [items, setItems] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showRecipeForm, setShowRecipeForm] = useState(false);
    const [selectedRecipe, setSelectedRecipe] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const { toast } = useToast();

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const user = await User.me();
            const [recipesData, itemsData] = await Promise.all([
                Recipe.filter({ created_by: user.email }, '-created_date'),
                Item.filter({ created_by: user.email })
            ]);
            
            setRecipes(recipesData || []);
            setItems(itemsData || []);
        } catch (error) {
            console.error('Error loading recipe data:', error);
            toast({
                title: 'Error',
                description: 'Failed to load recipe data.',
                variant: 'destructive'
            });
        }
        setIsLoading(false);
    };

    const handleEditRecipe = (recipe) => {
        setSelectedRecipe(recipe);
        setShowRecipeForm(true);
    };

    const handleDeleteRecipe = async (recipe) => {
        if (window.confirm(`Are you sure you want to delete the recipe "${recipe.recipe_name}"?`)) {
            try {
                await Recipe.delete(recipe.id);
                toast({
                    title: 'Recipe Deleted',
                    description: `Recipe "${recipe.recipe_name}" has been deleted.`
                });
                loadData();
            } catch (error) {
                toast({
                    title: 'Error',
                    description: 'Failed to delete recipe.',
                    variant: 'destructive'
                });
            }
        }
    };

    const handleFormClose = () => {
        setShowRecipeForm(false);
        setSelectedRecipe(null);
        loadData();
    };

    const filteredRecipes = recipes.filter(recipe =>
        recipe.recipe_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        recipe.category?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const calculateProfitMargin = (recipe) => {
        if (!recipe.suggested_selling_price || !recipe.total_production_cost) return 0;
        return ((recipe.suggested_selling_price - recipe.total_production_cost) / recipe.suggested_selling_price * 100).toFixed(1);
    };

    if (isLoading) {
        return (
            <div className="space-y-6">
                <div className="neu-card p-6 animate-pulse">
                    <div className="h-8 neu-inset rounded mb-4"></div>
                    <div className="space-y-3">
                        {[1,2,3].map(i => (
                            <div key={i} className="h-16 neu-inset rounded"></div>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <Card className="neu-card">
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle className="flex items-center gap-2 text-2xl font-bold text-neu-text-primary">
                            <ChefHat className="w-7 h-7 text-orange-600" />
                            Recipe Management
                        </CardTitle>
                        <p className="text-neu-text-secondary mt-1">
                            Manage your Bill of Materials and production recipes
                        </p>
                    </div>
                    <Dialog open={showRecipeForm} onOpenChange={setShowRecipeForm}>
                        <DialogTrigger asChild>
                            <Button className="neu-button-interactive">
                                <Plus className="w-4 h-4 mr-2" />
                                Create Recipe
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
                            <DialogHeader>
                                <DialogTitle>
                                    {selectedRecipe ? 'Edit Recipe' : 'Create New Recipe'}
                                </DialogTitle>
                            </DialogHeader>
                            <RecipeForm
                                recipe={selectedRecipe}
                                items={items}
                                onClose={handleFormClose}
                            />
                        </DialogContent>
                    </Dialog>
                </CardHeader>
            </Card>

            {/* Search and Filters */}
            <Card className="neu-card">
                <CardContent className="p-4">
                    <div className="flex gap-4 items-center">
                        <div className="flex-1">
                            <Input
                                placeholder="Search recipes by name or category..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="neu-inset border-0"
                            />
                        </div>
                        <Badge className="neu-button text-neu-text-primary">
                            {filteredRecipes.length} Recipe{filteredRecipes.length !== 1 ? 's' : ''}
                        </Badge>
                    </div>
                </CardContent>
            </Card>

            {/* Recipes List */}
            <div className="grid gap-4">
                {filteredRecipes.length === 0 ? (
                    <Card className="neu-card">
                        <CardContent className="p-12 text-center">
                            <ChefHat className="w-16 h-16 text-neu-text-secondary mx-auto mb-4" />
                            <h3 className="text-xl font-semibold text-neu-text-primary mb-2">
                                No Recipes Found
                            </h3>
                            <p className="text-neu-text-secondary mb-6">
                                {searchTerm ? 'No recipes match your search criteria.' : 'Create your first recipe to get started with production management.'}
                            </p>
                            <Button onClick={() => setShowRecipeForm(true)} className="neu-button-interactive">
                                <Plus className="w-4 h-4 mr-2" />
                                Create Your First Recipe
                            </Button>
                        </CardContent>
                    </Card>
                ) : (
                    filteredRecipes.map((recipe, index) => (
                        <motion.div
                            key={recipe.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                        >
                            <Card className="neu-card hover-lift">
                                <CardHeader>
                                    <div className="flex justify-between items-start">
                                        <div className="flex items-center gap-3">
                                            <div className="w-12 h-12 neu-button rounded-2xl flex items-center justify-center">
                                                <ChefHat className="w-6 h-6 text-orange-600" />
                                            </div>
                                            <div>
                                                <h3 className="text-xl font-bold text-neu-text-primary">
                                                    {recipe.recipe_name}
                                                </h3>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <Badge className={`neu-button text-xs ${recipe.is_active ? 'text-green-700' : 'text-red-700'}`}>
                                                        {recipe.is_active ? 'Active' : 'Inactive'}
                                                    </Badge>
                                                    <Badge className="neu-inset text-xs text-neu-text-secondary">
                                                        {recipe.category || 'Uncategorized'}
                                                    </Badge>
                                                    {recipe.serving_size && (
                                                        <Badge className="neu-inset text-xs text-neu-text-secondary">
                                                            Makes {recipe.serving_size} {recipe.serving_unit || 'units'}
                                                        </Badge>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleEditRecipe(recipe)}
                                                className="neu-button"
                                            >
                                                <Edit className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleDeleteRecipe(recipe)}
                                                className="neu-button text-red-600"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="grid md:grid-cols-3 gap-6">
                                        {/* Cost Breakdown */}
                                        <div className="neu-inset p-4 rounded-xl">
                                            <h4 className="font-semibold text-neu-text-primary mb-3 flex items-center gap-2">
                                                <Calculator className="w-4 h-4" />
                                                Cost Analysis
                                            </h4>
                                            <div className="space-y-2 text-sm">
                                                <div className="flex justify-between">
                                                    <span className="text-neu-text-secondary">Ingredients:</span>
                                                    <span className="font-medium text-neu-text-primary">
                                                        KES {(recipe.total_ingredient_cost || 0).toLocaleString()}
                                                    </span>
                                                </div>
                                                {recipe.labor_cost > 0 && (
                                                    <div className="flex justify-between">
                                                        <span className="text-neu-text-secondary">Labor:</span>
                                                        <span className="font-medium text-neu-text-primary">
                                                            KES {recipe.labor_cost.toLocaleString()}
                                                        </span>
                                                    </div>
                                                )}
                                                {recipe.overhead_cost > 0 && (
                                                    <div className="flex justify-between">
                                                        <span className="text-neu-text-secondary">Overhead:</span>
                                                        <span className="font-medium text-neu-text-primary">
                                                            KES {recipe.overhead_cost.toLocaleString()}
                                                        </span>
                                                    </div>
                                                )}
                                                <div className="border-t pt-2 flex justify-between font-semibold">
                                                    <span className="text-neu-text-primary">Total Cost:</span>
                                                    <span className="text-neu-text-primary">
                                                        KES {(recipe.total_production_cost || 0).toLocaleString()}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Profitability */}
                                        <div className="neu-inset p-4 rounded-xl">
                                            <h4 className="font-semibold text-neu-text-primary mb-3">
                                                Profitability
                                            </h4>
                                            <div className="space-y-2 text-sm">
                                                <div className="flex justify-between">
                                                    <span className="text-neu-text-secondary">Selling Price:</span>
                                                    <span className="font-medium text-neu-text-primary">
                                                        KES {(recipe.suggested_selling_price || 0).toLocaleString()}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-neu-text-secondary">Profit per Unit:</span>
                                                    <span className="font-medium text-green-600">
                                                        KES {((recipe.suggested_selling_price || 0) - (recipe.total_production_cost || 0)).toLocaleString()}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between font-semibold">
                                                    <span className="text-neu-text-primary">Margin:</span>
                                                    <span className={`${calculateProfitMargin(recipe) > 30 ? 'text-green-600' : calculateProfitMargin(recipe) > 15 ? 'text-yellow-600' : 'text-red-600'}`}>
                                                        {calculateProfitMargin(recipe)}%
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Recipe Details */}
                                        <div className="neu-inset p-4 rounded-xl">
                                            <h4 className="font-semibold text-neu-text-primary mb-3 flex items-center gap-2">
                                                <Clock className="w-4 h-4" />
                                                Recipe Info
                                            </h4>
                                            <div className="space-y-2 text-sm">
                                                <div className="flex justify-between">
                                                    <span className="text-neu-text-secondary">Ingredients:</span>
                                                    <span className="font-medium text-neu-text-primary">
                                                        {recipe.ingredients?.length || 0} items
                                                    </span>
                                                </div>
                                                {recipe.preparation_time && (
                                                    <div className="flex justify-between">
                                                        <span className="text-neu-text-secondary">Prep Time:</span>
                                                        <span className="font-medium text-neu-text-primary">
                                                            {recipe.preparation_time}
                                                        </span>
                                                    </div>
                                                )}
                                                {recipe.version && (
                                                    <div className="flex justify-between">
                                                        <span className="text-neu-text-secondary">Version:</span>
                                                        <span className="font-medium text-neu-text-primary">
                                                            {recipe.version}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Ingredients List */}
                                    {recipe.ingredients && recipe.ingredients.length > 0 && (
                                        <div className="mt-6">
                                            <h4 className="font-semibold text-neu-text-primary mb-3">Ingredients</h4>
                                            <div className="neu-inset rounded-xl p-4 overflow-x-auto">
                                                <Table>
                                                    <TableHeader>
                                                        <TableRow>
                                                            <TableHead>Ingredient</TableHead>
                                                            <TableHead>Quantity</TableHead>
                                                            <TableHead>Unit</TableHead>
                                                            <TableHead className="text-right">Cost</TableHead>
                                                        </TableRow>
                                                    </TableHeader>
                                                    <TableBody>
                                                        {recipe.ingredients.map((ingredient, idx) => (
                                                            <TableRow key={idx}>
                                                                <TableCell className="font-medium">
                                                                    {ingredient.ingredient_name}
                                                                    {ingredient.is_optional && (
                                                                        <Badge className="ml-2 text-xs neu-inset">Optional</Badge>
                                                                    )}
                                                                </TableCell>
                                                                <TableCell>{ingredient.quantity_needed}</TableCell>
                                                                <TableCell>{ingredient.unit}</TableCell>
                                                                <TableCell className="text-right">
                                                                    KES {(ingredient.total_cost || 0).toLocaleString()}
                                                                </TableCell>
                                                            </TableRow>
                                                        ))}
                                                    </TableBody>
                                                </Table>
                                            </div>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </motion.div>
                    ))
                )}
            </div>

            <style jsx>{`
                .hover-lift:hover {
                    box-shadow: 
                        12px 12px 24px rgba(174, 174, 192, 0.5),
                        -12px -12px 24px rgba(255, 255, 255, 0.9);
                    transform: translateY(-2px);
                }
            `}</style>
        </div>
    );
}