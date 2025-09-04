import React, { useState, useEffect } from 'react';
import { Recipe } from '@/api/entities';
import { Item } from '@/api/entities';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from '@/components/ui/use-toast';
import { Plus, Trash2, Calculator, Save, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function RecipeForm({ recipe, items, onClose }) {
    const [formData, setFormData] = useState({
        recipe_name: '',
        recipe_code: '',
        finished_product_id: '',
        category: 'food',
        serving_size: 1,
        serving_unit: 'piece',
        ingredients: [],
        labor_cost: 0,
        overhead_cost: 0,
        target_profit_margin: 40,
        preparation_time: '',
        instructions: '',
        nutritional_info: {
            calories: 0,
            protein: 0,
            carbs: 0,
            fat: 0
        },
        allergens: [],
        is_active: true,
        version: '1.0'
    });

    const [availableIngredients, setAvailableIngredients] = useState([]);
    const [finishedProducts, setFinishedProducts] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [calculatedCosts, setCalculatedCosts] = useState({
        totalIngredientCost: 0,
        totalProductionCost: 0,
        suggestedSellingPrice: 0
    });
    const { toast } = useToast();

    useEffect(() => {
        // Separate ingredients from finished products
        const ingredients = items.filter(item => !item.is_finished_product);
        const products = items.filter(item => item.is_finished_product || !item.is_trackable);
        
        setAvailableIngredients(ingredients);
        setFinishedProducts(products);

        // Pre-fill form if editing
        if (recipe) {
            setFormData({
                ...recipe,
                ingredients: recipe.ingredients || [],
                nutritional_info: recipe.nutritional_info || {
                    calories: 0,
                    protein: 0,
                    carbs: 0,
                    fat: 0
                },
                allergens: recipe.allergens || []
            });
        } else {
            // Generate recipe code for new recipes
            const recipeCount = Math.floor(Math.random() * 9999) + 1;
            setFormData(prev => ({
                ...prev,
                recipe_code: `RCP${recipeCount.toString().padStart(4, '0')}`
            }));
        }
    }, [recipe, items]);

    useEffect(() => {
        calculateCosts();
    }, [formData.ingredients, formData.labor_cost, formData.overhead_cost, formData.target_profit_margin]);

    const calculateCosts = () => {
        const totalIngredientCost = formData.ingredients.reduce((sum, ingredient) => 
            sum + (ingredient.total_cost || 0), 0);
        
        const totalProductionCost = totalIngredientCost + 
            (parseFloat(formData.labor_cost) || 0) + 
            (parseFloat(formData.overhead_cost) || 0);
        
        const marginDecimal = (parseFloat(formData.target_profit_margin) || 40) / 100;
        const suggestedSellingPrice = totalProductionCost / (1 - marginDecimal);

        setCalculatedCosts({
            totalIngredientCost,
            totalProductionCost,
            suggestedSellingPrice
        });
    };

    const addIngredient = () => {
        setFormData(prev => ({
            ...prev,
            ingredients: [...prev.ingredients, {
                ingredient_id: '',
                ingredient_name: '',
                quantity_needed: 0,
                unit: 'g',
                cost_per_unit: 0,
                total_cost: 0,
                is_optional: false
            }]
        }));
    };

    const updateIngredient = (index, field, value) => {
        const updatedIngredients = [...formData.ingredients];
        updatedIngredients[index][field] = value;

        // Auto-calculate total cost when quantity or cost per unit changes
        if (field === 'quantity_needed' || field === 'cost_per_unit') {
            updatedIngredients[index].total_cost = 
                (updatedIngredients[index].quantity_needed || 0) * 
                (updatedIngredients[index].cost_per_unit || 0);
        }

        // Auto-fill ingredient name and cost when ingredient is selected
        if (field === 'ingredient_id' && value) {
            const selectedItem = availableIngredients.find(item => item.id === value);
            if (selectedItem) {
                updatedIngredients[index].ingredient_name = selectedItem.item_name;
                updatedIngredients[index].cost_per_unit = selectedItem.unit_cost || 0;
                updatedIngredients[index].total_cost = 
                    (updatedIngredients[index].quantity_needed || 0) * 
                    (selectedItem.unit_cost || 0);
            }
        }

        setFormData(prev => ({
            ...prev,
            ingredients: updatedIngredients
        }));
    };

    const removeIngredient = (index) => {
        setFormData(prev => ({
            ...prev,
            ingredients: prev.ingredients.filter((_, i) => i !== index)
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            // Validate required fields
            if (!formData.recipe_name.trim()) {
                throw new Error('Recipe name is required');
            }

            if (!formData.finished_product_id) {
                throw new Error('Please select a finished product');
            }

            if (formData.ingredients.length === 0) {
                throw new Error('At least one ingredient is required');
            }

            // Validate all ingredients have required data
            const invalidIngredients = formData.ingredients.filter(ing => 
                !ing.ingredient_id || !ing.ingredient_name || ing.quantity_needed <= 0
            );

            if (invalidIngredients.length > 0) {
                throw new Error('All ingredients must have a name, quantity, and be properly selected');
            }

            const recipeData = {
                ...formData,
                total_ingredient_cost: calculatedCosts.totalIngredientCost,
                total_production_cost: calculatedCosts.totalProductionCost,
                suggested_selling_price: calculatedCosts.suggestedSellingPrice,
                last_cost_update: new Date().toISOString()
            };

            if (recipe) {
                await Recipe.update(recipe.id, recipeData);
                toast({
                    title: 'Recipe Updated',
                    description: `Recipe "${formData.recipe_name}" has been updated successfully.`
                });
            } else {
                await Recipe.create(recipeData);
                toast({
                    title: 'Recipe Created',
                    description: `Recipe "${formData.recipe_name}" has been created successfully.`
                });
            }

            onClose();
        } catch (error) {
            console.error('Error saving recipe:', error);
            toast({
                title: 'Error',
                description: error.message || 'Failed to save recipe.',
                variant: 'destructive'
            });
        }
        setIsSubmitting(false);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Information */}
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle className="text-lg font-semibold text-neu-text-primary">
                        Basic Information
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="recipe_name">Recipe Name *</Label>
                            <Input
                                id="recipe_name"
                                value={formData.recipe_name}
                                onChange={(e) => setFormData(prev => ({...prev, recipe_name: e.target.value}))}
                                placeholder="e.g., Beef Stew, Chocolate Cake"
                                className="neu-inset border-0"
                                required
                            />
                        </div>
                        <div>
                            <Label htmlFor="recipe_code">Recipe Code</Label>
                            <Input
                                id="recipe_code"
                                value={formData.recipe_code}
                                onChange={(e) => setFormData(prev => ({...prev, recipe_code: e.target.value}))}
                                placeholder="Auto-generated"
                                className="neu-inset border-0"
                            />
                        </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="finished_product">Finished Product *</Label>
                            <Select 
                                value={formData.finished_product_id} 
                                onValueChange={(value) => setFormData(prev => ({...prev, finished_product_id: value}))}
                            >
                                <SelectTrigger className="neu-inset border-0">
                                    <SelectValue placeholder="Select finished product" />
                                </SelectTrigger>
                                <SelectContent>
                                    {finishedProducts.map(product => (
                                        <SelectItem key={product.id} value={product.id}>
                                            {product.item_name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label htmlFor="category">Category</Label>
                            <Select 
                                value={formData.category} 
                                onValueChange={(value) => setFormData(prev => ({...prev, category: value}))}
                            >
                                <SelectTrigger className="neu-inset border-0">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="food">Food</SelectItem>
                                    <SelectItem value="beverage">Beverage</SelectItem>
                                    <SelectItem value="manufactured">Manufactured</SelectItem>
                                    <SelectItem value="assembled">Assembled</SelectItem>
                                    <SelectItem value="other">Other</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid md:grid-cols-3 gap-4">
                        <div>
                            <Label htmlFor="serving_size">Serving Size</Label>
                            <Input
                                id="serving_size"
                                type="number"
                                min="0.1"
                                step="0.1"
                                value={formData.serving_size}
                                onChange={(e) => setFormData(prev => ({...prev, serving_size: parseFloat(e.target.value) || 1}))}
                                className="neu-inset border-0"
                            />
                        </div>
                        <div>
                            <Label htmlFor="serving_unit">Unit</Label>
                            <Input
                                id="serving_unit"
                                value={formData.serving_unit}
                                onChange={(e) => setFormData(prev => ({...prev, serving_unit: e.target.value}))}
                                placeholder="e.g., piece, plate, bottle"
                                className="neu-inset border-0"
                            />
                        </div>
                        <div>
                            <Label htmlFor="preparation_time">Prep Time</Label>
                            <Input
                                id="preparation_time"
                                value={formData.preparation_time}
                                onChange={(e) => setFormData(prev => ({...prev, preparation_time: e.target.value}))}
                                placeholder="e.g., 30 minutes"
                                className="neu-inset border-0"
                            />
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Ingredients */}
            <Card className="neu-card">
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-lg font-semibold text-neu-text-primary">
                        Ingredients ({formData.ingredients.length})
                    </CardTitle>
                    <Button type="button" onClick={addIngredient} className="neu-button">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Ingredient
                    </Button>
                </CardHeader>
                <CardContent>
                    {formData.ingredients.length === 0 ? (
                        <div className="text-center py-8 neu-inset rounded-xl">
                            <p className="text-neu-text-secondary">No ingredients added yet. Click "Add Ingredient" to start building your recipe.</p>
                        </div>
                    ) : (
                        <div className="neu-inset rounded-xl overflow-hidden">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Ingredient *</TableHead>
                                        <TableHead>Quantity *</TableHead>
                                        <TableHead>Unit</TableHead>
                                        <TableHead>Cost/Unit</TableHead>
                                        <TableHead>Total Cost</TableHead>
                                        <TableHead>Optional</TableHead>
                                        <TableHead></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    <AnimatePresence>
                                        {formData.ingredients.map((ingredient, index) => (
                                            <motion.tr
                                                key={index}
                                                initial={{ opacity: 0, x: -20 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                exit={{ opacity: 0, x: 20 }}
                                                className="border-b"
                                            >
                                                <TableCell className="p-2">
                                                    <Select
                                                        value={ingredient.ingredient_id}
                                                        onValueChange={(value) => updateIngredient(index, 'ingredient_id', value)}
                                                    >
                                                        <SelectTrigger className="neu-inset border-0 h-8">
                                                            <SelectValue placeholder="Select ingredient" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {availableIngredients.map(item => (
                                                                <SelectItem key={item.id} value={item.id}>
                                                                    {item.item_name}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </TableCell>
                                                <TableCell className="p-2">
                                                    <Input
                                                        type="number"
                                                        min="0"
                                                        step="0.01"
                                                        value={ingredient.quantity_needed}
                                                        onChange={(e) => updateIngredient(index, 'quantity_needed', parseFloat(e.target.value) || 0)}
                                                        className="neu-inset border-0 h-8"
                                                    />
                                                </TableCell>
                                                <TableCell className="p-2">
                                                    <Select
                                                        value={ingredient.unit}
                                                        onValueChange={(value) => updateIngredient(index, 'unit', value)}
                                                    >
                                                        <SelectTrigger className="neu-inset border-0 h-8">
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="g">Grams (g)</SelectItem>
                                                            <SelectItem value="kg">Kilograms (kg)</SelectItem>
                                                            <SelectItem value="ml">Milliliters (ml)</SelectItem>
                                                            <SelectItem value="l">Liters (l)</SelectItem>
                                                            <SelectItem value="pieces">Pieces</SelectItem>
                                                            <SelectItem value="cups">Cups</SelectItem>
                                                            <SelectItem value="tbsp">Tablespoons</SelectItem>
                                                            <SelectItem value="tsp">Teaspoons</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                </TableCell>
                                                <TableCell className="p-2">
                                                    <Input
                                                        type="number"
                                                        min="0"
                                                        step="0.01"
                                                        value={ingredient.cost_per_unit}
                                                        onChange={(e) => updateIngredient(index, 'cost_per_unit', parseFloat(e.target.value) || 0)}
                                                        className="neu-inset border-0 h-8"
                                                    />
                                                </TableCell>
                                                <TableCell className="p-2">
                                                    <div className="neu-inset h-8 px-3 rounded flex items-center font-medium">
                                                        KES {(ingredient.total_cost || 0).toFixed(2)}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="p-2">
                                                    <Checkbox
                                                        checked={ingredient.is_optional}
                                                        onCheckedChange={(checked) => updateIngredient(index, 'is_optional', checked)}
                                                    />
                                                </TableCell>
                                                <TableCell className="p-2">
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => removeIngredient(index)}
                                                        className="text-red-600 hover:text-red-700"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                </TableCell>
                                            </motion.tr>
                                        ))}
                                    </AnimatePresence>
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Cost Analysis */}
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle className="text-lg font-semibold text-neu-text-primary flex items-center gap-2">
                        <Calculator className="w-5 h-5" />
                        Cost Analysis & Pricing
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid md:grid-cols-2 gap-6">
                        {/* Additional Costs */}
                        <div className="space-y-4">
                            <h4 className="font-semibold text-neu-text-primary">Additional Costs</h4>
                            <div>
                                <Label htmlFor="labor_cost">Labor Cost (KES)</Label>
                                <Input
                                    id="labor_cost"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={formData.labor_cost}
                                    onChange={(e) => setFormData(prev => ({...prev, labor_cost: parseFloat(e.target.value) || 0}))}
                                    className="neu-inset border-0"
                                />
                            </div>
                            <div>
                                <Label htmlFor="overhead_cost">Overhead Cost (KES)</Label>
                                <Input
                                    id="overhead_cost"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={formData.overhead_cost}
                                    onChange={(e) => setFormData(prev => ({...prev, overhead_cost: parseFloat(e.target.value) || 0}))}
                                    className="neu-inset border-0"
                                />
                            </div>
                            <div>
                                <Label htmlFor="target_profit_margin">Target Profit Margin (%)</Label>
                                <Input
                                    id="target_profit_margin"
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.1"
                                    value={formData.target_profit_margin}
                                    onChange={(e) => setFormData(prev => ({...prev, target_profit_margin: parseFloat(e.target.value) || 40}))}
                                    className="neu-inset border-0"
                                />
                            </div>
                        </div>

                        {/* Cost Breakdown */}
                        <div className="neu-inset p-4 rounded-xl">
                            <h4 className="font-semibold text-neu-text-primary mb-4">Cost Breakdown</h4>
                            <div className="space-y-3">
                                <div className="flex justify-between text-sm">
                                    <span className="text-neu-text-secondary">Ingredients:</span>
                                    <span className="font-medium">KES {calculatedCosts.totalIngredientCost.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-neu-text-secondary">Labor:</span>
                                    <span className="font-medium">KES {(parseFloat(formData.labor_cost) || 0).toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-neu-text-secondary">Overhead:</span>
                                    <span className="font-medium">KES {(parseFloat(formData.overhead_cost) || 0).toFixed(2)}</span>
                                </div>
                                <hr className="my-2" />
                                <div className="flex justify-between font-semibold">
                                    <span>Total Production Cost:</span>
                                    <span>KES {calculatedCosts.totalProductionCost.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between font-semibold text-green-600">
                                    <span>Suggested Selling Price:</span>
                                    <span>KES {calculatedCosts.suggestedSellingPrice.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between font-semibold text-blue-600">
                                    <span>Profit per Unit:</span>
                                    <span>KES {(calculatedCosts.suggestedSellingPrice - calculatedCosts.totalProductionCost).toFixed(2)}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Instructions */}
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle className="text-lg font-semibold text-neu-text-primary">
                        Instructions & Notes
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div>
                        <Label htmlFor="instructions">Preparation Instructions</Label>
                        <Textarea
                            id="instructions"
                            value={formData.instructions}
                            onChange={(e) => setFormData(prev => ({...prev, instructions: e.target.value}))}
                            placeholder="Step-by-step preparation instructions..."
                            className="neu-inset border-0 h-24"
                        />
                    </div>
                </CardContent>
            </Card>

            {/* Form Actions */}
            <div className="flex justify-end gap-4">
                <Button type="button" variant="outline" onClick={onClose} className="neu-button">
                    Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting} className="neu-button-interactive">
                    <Save className="w-4 h-4 mr-2" />
                    {isSubmitting ? 'Saving...' : (recipe ? 'Update Recipe' : 'Create Recipe')}
                </Button>
            </div>
        </form>
    );
}