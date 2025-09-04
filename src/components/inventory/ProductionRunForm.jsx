import React, { useState, useEffect } from 'react';
import { ProductionRun } from '@/api/entities';
import { Recipe } from '@/api/entities';
import { Item } from '@/api/entities';
import { Transaction } from '@/api/entities';
import { User } from '@/api/entities';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from '@/components/ui/use-toast';
import { Factory, AlertTriangle, CheckCircle, Save } from 'lucide-react';

export default function ProductionRunForm({ productionRun, onClose }) {
    const [formData, setFormData] = useState({
        production_date: new Date().toISOString().split('T')[0],
        recipe_id: '',
        quantity_produced: 1,
        batch_number: '',
        ingredients_used: [],
        labor_cost: 0,
        overhead_cost: 0,
        waste_amount: 0,
        quality_grade: 'A',
        produced_by: '',
        notes: '',
        status: 'completed'
    });

    const [availableRecipes, setAvailableRecipes] = useState([]);
    const [selectedRecipe, setSelectedRecipe] = useState(null);
    const [calculatedCosts, setCalculatedCosts] = useState({
        totalIngredientCost: 0,
        totalProductionCost: 0,
        costPerUnit: 0
    });
    const [stockWarnings, setStockWarnings] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        loadRecipes();
        generateBatchNumber();
        
        if (productionRun) {
            setFormData({
                ...productionRun,
                production_date: productionRun.production_date || new Date().toISOString().split('T')[0],
                ingredients_used: productionRun.ingredients_used || []
            });
        }
    }, [productionRun]);

    useEffect(() => {
        if (formData.recipe_id) {
            loadSelectedRecipe();
        }
    }, [formData.recipe_id]);

    useEffect(() => {
        calculateProductionCosts();
        checkStockLevels();
    }, [formData.ingredients_used, formData.labor_cost, formData.overhead_cost, formData.quantity_produced]);

    const loadRecipes = async () => {
        try {
            const user = await User.me();
            const recipes = await Recipe.filter({ created_by: user.email, is_active: true });
            setAvailableRecipes(recipes || []);
        } catch (error) {
            console.error('Error loading recipes:', error);
        }
    };

    const loadSelectedRecipe = async () => {
        try {
            const recipe = await Recipe.get(formData.recipe_id);
            setSelectedRecipe(recipe);
            
            // Pre-fill ingredients from recipe
            if (recipe.ingredients && !productionRun) {
                const scaledIngredients = recipe.ingredients.map(ingredient => ({
                    ingredient_id: ingredient.ingredient_id,
                    ingredient_name: ingredient.ingredient_name,
                    quantity_used: ingredient.quantity_needed * formData.quantity_produced,
                    unit: ingredient.unit,
                    cost_at_production: ingredient.cost_per_unit,
                    total_cost: ingredient.quantity_needed * formData.quantity_produced * ingredient.cost_per_unit
                }));
                
                setFormData(prev => ({
                    ...prev,
                    recipe_name: recipe.recipe_name,
                    ingredients_used: scaledIngredients,
                    labor_cost: (recipe.labor_cost || 0) * formData.quantity_produced,
                    overhead_cost: (recipe.overhead_cost || 0) * formData.quantity_produced
                }));
            }
        } catch (error) {
            console.error('Error loading recipe:', error);
        }
    };

    const generateBatchNumber = () => {
        const today = new Date();
        const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
        const timeStr = today.toTimeString().slice(0, 5).replace(':', '');
        const batchNumber = `BATCH-${dateStr}-${timeStr}`;
        
        setFormData(prev => ({
            ...prev,
            batch_number: batchNumber
        }));
    };

    const calculateProductionCosts = () => {
        const totalIngredientCost = formData.ingredients_used.reduce((sum, ingredient) => 
            sum + (ingredient.total_cost || 0), 0);
        
        const totalProductionCost = totalIngredientCost + 
            (parseFloat(formData.labor_cost) || 0) + 
            (parseFloat(formData.overhead_cost) || 0);
        
        const costPerUnit = formData.quantity_produced > 0 ? 
            totalProductionCost / formData.quantity_produced : 0;

        setCalculatedCosts({
            totalIngredientCost,
            totalProductionCost,
            costPerUnit
        });
    };

    const checkStockLevels = async () => {
        try {
            const warnings = [];
            
            for (const ingredient of formData.ingredients_used) {
                if (ingredient.ingredient_id) {
                    const item = await Item.get(ingredient.ingredient_id);
                    const currentStock = item.current_stock || 0;
                    const neededQuantity = ingredient.quantity_used || 0;
                    
                    if (currentStock < neededQuantity) {
                        warnings.push({
                            ingredient: ingredient.ingredient_name,
                            needed: neededQuantity,
                            available: currentStock,
                            shortage: neededQuantity - currentStock
                        });
                    }
                }
            }
            
            setStockWarnings(warnings);
        } catch (error) {
            console.error('Error checking stock levels:', error);
        }
    };

    const updateIngredient = (index, field, value) => {
        const updatedIngredients = [...formData.ingredients_used];
        updatedIngredients[index][field] = value;

        // Auto-calculate total cost when quantity or cost changes
        if (field === 'quantity_used' || field === 'cost_at_production') {
            updatedIngredients[index].total_cost = 
                (updatedIngredients[index].quantity_used || 0) * 
                (updatedIngredients[index].cost_at_production || 0);
        }

        setFormData(prev => ({
            ...prev,
            ingredients_used: updatedIngredients
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            // Validate required fields
            if (!formData.recipe_id) {
                throw new Error('Please select a recipe');
            }

            if (formData.quantity_produced <= 0) {
                throw new Error('Quantity produced must be greater than 0');
            }

            // Check for stock shortages
            if (stockWarnings.length > 0) {
                const proceedWithShortage = window.confirm(
                    `Warning: There are stock shortages for ${stockWarnings.length} ingredient(s). Do you want to proceed anyway?`
                );
                if (!proceedWithShortage) {
                    setIsSubmitting(false);
                    return;
                }
            }

            const productionData = {
                ...formData,
                total_ingredient_cost: calculatedCosts.totalIngredientCost,
                total_production_cost: calculatedCosts.totalProductionCost,
                cost_per_unit: calculatedCosts.costPerUnit
            };

            let savedProduction;
            if (productionRun) {
                savedProduction = await ProductionRun.update(productionRun.id, productionData);
                toast({
                    title: 'Production Run Updated',
                    description: `Production run for ${formData.recipe_name} has been updated.`
                });
            } else {
                savedProduction = await ProductionRun.create(productionData);
                toast({
                    title: 'Production Run Created',
                    description: `Production run for ${formData.recipe_name} has been recorded.`
                });

                // Update inventory levels for consumed ingredients
                for (const ingredient of formData.ingredients_used) {
                    if (ingredient.ingredient_id && ingredient.quantity_used > 0) {
                        try {
                            const item = await Item.get(ingredient.ingredient_id);
                            const newStock = Math.max(0, (item.current_stock || 0) - ingredient.quantity_used);
                            await Item.update(ingredient.ingredient_id, { current_stock: newStock });
                        } catch (error) {
                            console.warn(`Failed to update stock for ${ingredient.ingredient_name}:`, error);
                        }
                    }
                }

                // Update finished product inventory
                if (selectedRecipe?.finished_product_id) {
                    try {
                        const finishedProduct = await Item.get(selectedRecipe.finished_product_id);
                        const newStock = (finishedProduct.current_stock || 0) + formData.quantity_produced;
                        const newCostPrice = calculatedCosts.costPerUnit;
                        
                        await Item.update(selectedRecipe.finished_product_id, { 
                            current_stock: newStock,
                            unit_cost: newCostPrice  // Update cost price based on production
                        });
                    } catch (error) {
                        console.warn('Failed to update finished product inventory:', error);
                    }
                }

                // Create inventory transaction
                await createInventoryTransaction(savedProduction);
            }

            onClose();
        } catch (error) {
            console.error('Error saving production run:', error);
            toast({
                title: 'Error',
                description: error.message || 'Failed to save production run.',
                variant: 'destructive'
            });
        }
        setIsSubmitting(false);
    };

    const createInventoryTransaction = async (productionRun) => {
        try {
            const journalEntries = [];

            // Debit: Work in Progress / Inventory (ingredients consumed)
            journalEntries.push({
                account_code: '1350',
                account_name: 'Work in Progress',
                debit_amount: calculatedCosts.totalIngredientCost,
                credit_amount: 0,
                description: `Raw materials consumed - ${formData.recipe_name}`
            });

            // Credit: Raw Materials Inventory
            journalEntries.push({
                account_code: '1300',
                account_name: 'Raw Materials Inventory',
                debit_amount: 0,
                credit_amount: calculatedCosts.totalIngredientCost,
                description: `Raw materials consumed - ${formData.recipe_name}`
            });

            // Add labor and overhead if applicable
            if (formData.labor_cost > 0) {
                journalEntries.push({
                    account_code: '1350',
                    account_name: 'Work in Progress',
                    debit_amount: formData.labor_cost,
                    credit_amount: 0,
                    description: `Labor cost - ${formData.recipe_name}`
                });

                journalEntries.push({
                    account_code: '2100',
                    account_name: 'Wages Payable',
                    debit_amount: 0,
                    credit_amount: formData.labor_cost,
                    description: `Labor allocation - ${formData.recipe_name}`
                });
            }

            // Transfer from WIP to Finished Goods
            journalEntries.push({
                account_code: '1310',
                account_name: 'Finished Goods Inventory',
                debit_amount: calculatedCosts.totalProductionCost,
                credit_amount: 0,
                description: `Finished goods produced - ${formData.recipe_name}`
            });

            journalEntries.push({
                account_code: '1350',
                account_name: 'Work in Progress',
                debit_amount: 0,
                credit_amount: calculatedCosts.totalProductionCost,
                description: `Transfer to finished goods - ${formData.recipe_name}`
            });

            const transaction = await Transaction.create({
                transaction_date: formData.production_date,
                reference_number: formData.batch_number,
                description: `Production Run - ${formData.recipe_name} (${formData.quantity_produced} units)`,
                total_amount: calculatedCosts.totalProductionCost,
                currency: 'KES',
                transaction_type: 'adjustment',
                journal_entries: journalEntries,
                status: 'posted'
            });

            // Link transaction to production run
            await ProductionRun.update(productionRun.id, {
                inventory_transaction_id: transaction.id
            });

        } catch (error) {
            console.error('Error creating inventory transaction:', error);
            // Don't fail the entire production run if transaction creation fails
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Information */}
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle className="text-lg font-semibold text-neu-text-primary flex items-center gap-2">
                        <Factory className="w-5 h-5" />
                        Production Details
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="production_date">Production Date *</Label>
                            <Input
                                id="production_date"
                                type="date"
                                value={formData.production_date}
                                onChange={(e) => setFormData(prev => ({...prev, production_date: e.target.value}))}
                                className="neu-inset border-0"
                                required
                            />
                        </div>
                        <div>
                            <Label htmlFor="recipe_id">Recipe *</Label>
                            <Select 
                                value={formData.recipe_id} 
                                onValueChange={(value) => setFormData(prev => ({...prev, recipe_id: value}))}
                            >
                                <SelectTrigger className="neu-inset border-0">
                                    <SelectValue placeholder="Select recipe" />
                                </SelectTrigger>
                                <SelectContent>
                                    {availableRecipes.map(recipe => (
                                        <SelectItem key={recipe.id} value={recipe.id}>
                                            {recipe.recipe_name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid md:grid-cols-3 gap-4">
                        <div>
                            <Label htmlFor="quantity_produced">Quantity Produced *</Label>
                            <Input
                                id="quantity_produced"
                                type="number"
                                min="0.1"
                                step="0.1"
                                value={formData.quantity_produced}
                                onChange={(e) => {
                                    const quantity = parseFloat(e.target.value) || 1;
                                    setFormData(prev => ({...prev, quantity_produced: quantity}));
                                    
                                    // Scale ingredients if recipe is selected and this is a new production run
                                    if (selectedRecipe && selectedRecipe.ingredients && !productionRun) {
                                        const scaledIngredients = selectedRecipe.ingredients.map(ingredient => ({
                                            ingredient_id: ingredient.ingredient_id,
                                            ingredient_name: ingredient.ingredient_name,
                                            quantity_used: ingredient.quantity_needed * quantity,
                                            unit: ingredient.unit,
                                            cost_at_production: ingredient.cost_per_unit,
                                            total_cost: ingredient.quantity_needed * quantity * ingredient.cost_per_unit
                                        }));
                                        
                                        setFormData(prev => ({
                                            ...prev,
                                            ingredients_used: scaledIngredients,
                                            labor_cost: (selectedRecipe.labor_cost || 0) * quantity,
                                            overhead_cost: (selectedRecipe.overhead_cost || 0) * quantity
                                        }));
                                    }
                                }}
                                className="neu-inset border-0"
                                required
                            />
                        </div>
                        <div>
                            <Label htmlFor="quality_grade">Quality Grade</Label>
                            <Select 
                                value={formData.quality_grade} 
                                onValueChange={(value) => setFormData(prev => ({...prev, quality_grade: value}))}
                            >
                                <SelectTrigger className="neu-inset border-0">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="A">Grade A</SelectItem>
                                    <SelectItem value="B">Grade B</SelectItem>
                                    <SelectItem value="C">Grade C</SelectItem>
                                    <SelectItem value="Rejected">Rejected</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label htmlFor="batch_number">Batch Number</Label>
                            <Input
                                id="batch_number"
                                value={formData.batch_number}
                                onChange={(e) => setFormData(prev => ({...prev, batch_number: e.target.value}))}
                                className="neu-inset border-0"
                                placeholder="Auto-generated"
                            />
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Stock Warnings */}
            {stockWarnings.length > 0 && (
                <Card className="neu-card border-orange-200">
                    <CardHeader>
                        <CardTitle className="text-orange-700 flex items-center gap-2">
                            <AlertTriangle className="w-5 h-5" />
                            Stock Warnings
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                            {stockWarnings.map((warning, index) => (
                                <div key={index} className="bg-orange-50 p-3 rounded-lg">
                                    <p className="text-sm text-orange-800">
                                        <strong>{warning.ingredient}</strong>: Need {warning.needed}, but only {warning.available} available. 
                                        Short by {warning.shortage} units.
                                    </p>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Ingredients Used */}
            {formData.ingredients_used.length > 0 && (
                <Card className="neu-card">
                    <CardHeader>
                        <CardTitle className="text-lg font-semibold text-neu-text-primary">
                            Ingredients Used ({formData.ingredients_used.length})
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="neu-inset rounded-xl overflow-hidden">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Ingredient</TableHead>
                                        <TableHead>Quantity Used</TableHead>
                                        <TableHead>Unit</TableHead>
                                        <TableHead>Cost/Unit</TableHead>
                                        <TableHead>Total Cost</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {formData.ingredients_used.map((ingredient, index) => (
                                        <TableRow key={index}>
                                            <TableCell className="font-medium">
                                                {ingredient.ingredient_name}
                                            </TableCell>
                                            <TableCell>
                                                <Input
                                                    type="number"
                                                    min="0"
                                                    step="0.01"
                                                    value={ingredient.quantity_used}
                                                    onChange={(e) => updateIngredient(index, 'quantity_used', parseFloat(e.target.value) || 0)}
                                                    className="neu-inset border-0 h-8"
                                                />
                                            </TableCell>
                                            <TableCell>{ingredient.unit}</TableCell>
                                            <TableCell>
                                                <Input
                                                    type="number"
                                                    min="0"
                                                    step="0.01"
                                                    value={ingredient.cost_at_production}
                                                    onChange={(e) => updateIngredient(index, 'cost_at_production', parseFloat(e.target.value) || 0)}
                                                    className="neu-inset border-0 h-8"
                                                />
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                KES {(ingredient.total_cost || 0).toFixed(2)}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Additional Costs & Summary */}
            <div className="grid md:grid-cols-2 gap-6">
                {/* Additional Costs */}
                <Card className="neu-card">
                    <CardHeader>
                        <CardTitle className="text-lg font-semibold text-neu-text-primary">
                            Additional Costs
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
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
                            <Label htmlFor="waste_amount">Waste Amount</Label>
                            <Input
                                id="waste_amount"
                                type="number"
                                min="0"
                                step="0.01"
                                value={formData.waste_amount}
                                onChange={(e) => setFormData(prev => ({...prev, waste_amount: parseFloat(e.target.value) || 0}))}
                                className="neu-inset border-0"
                            />
                        </div>
                        <div>
                            <Label htmlFor="produced_by">Produced By</Label>
                            <Input
                                id="produced_by"
                                value={formData.produced_by}
                                onChange={(e) => setFormData(prev => ({...prev, produced_by: e.target.value}))}
                                placeholder="Employee name"
                                className="neu-inset border-0"
                            />
                        </div>
                    </CardContent>
                </Card>

                {/* Cost Summary */}
                <Card className="neu-card">
                    <CardHeader>
                        <CardTitle className="text-lg font-semibold text-neu-text-primary">
                            Cost Summary
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="neu-inset p-4 rounded-xl space-y-3">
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
                            <hr />
                            <div className="flex justify-between font-semibold">
                                <span>Total Production Cost:</span>
                                <span>KES {calculatedCosts.totalProductionCost.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between font-semibold text-blue-600">
                                <span>Cost per Unit:</span>
                                <span>KES {calculatedCosts.costPerUnit.toFixed(2)}</span>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Notes */}
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle className="text-lg font-semibold text-neu-text-primary">
                        Production Notes
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <Textarea
                        value={formData.notes}
                        onChange={(e) => setFormData(prev => ({...prev, notes: e.target.value}))}
                        placeholder="Any observations, issues, or notes about this production run..."
                        className="neu-inset border-0 h-20"
                    />
                </CardContent>
            </Card>

            {/* Form Actions */}
            <div className="flex justify-end gap-4">
                <Button type="button" variant="outline" onClick={onClose} className="neu-button">
                    Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting} className="neu-button-interactive">
                    <Save className="w-4 h-4 mr-2" />
                    {isSubmitting ? 'Saving...' : (productionRun ? 'Update Production Run' : 'Record Production Run')}
                </Button>
            </div>
        </form>
    );
}