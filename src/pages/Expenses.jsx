import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import DataService from '../components/services/DataService';
import ExpenseList from '../components/expenses/ExpenseList';
import ExpenseForm from '../components/expenses/ExpenseForm';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Receipt, ShoppingCart, Building2, Plus, AlertCircle, ScanLine, Download } from 'lucide-react';
import SuppliersTab from '../components/expenses/SuppliersTab';
import PurchaseOrdersTab from '../components/expenses/PurchaseOrdersTab';
import PrerequisiteChecker from '../components/utils/PrerequisiteChecker';
import { Expense } from '@/api/entities';
import { User } from '@/api/entities';
import TransactionAutomationService from '../components/services/TransactionAutomationService';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import AiExpenseCreator from "@/components/expenses/AiExpenseCreator";
import { exportSalesData } from "@/api/functions";
import EWalletPaymentModal from '../components/expenses/EWalletPaymentModal';

export default function ExpensesPage() {
    const [activeTab, setActiveTab] = useState("expenses");
    const [data, setData] = useState({
        expenses: [],
        suppliers: [],
        items: [],
        purchaseOrders: []
    });
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [editingExpense, setEditingExpense] = useState(null);
    const [isAiSheetOpen, setIsAiSheetOpen] = useState(false);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [selectedExpenseForPayment, setSelectedExpenseForPayment] = useState(null);

    const { toast } = useToast();

    const refreshData = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const result = await DataService.loadExpensePageData();
            if (result.success) {
                setData({
                    expenses: result.expenses || [],
                    suppliers: result.suppliers || [],
                    items: result.items || [],
                    purchaseOrders: result.purchaseOrders || []
                });
            } else {
                throw new Error(result.error?.message || 'Failed to load expense data.');
            }
        } catch (err) {
            console.error('Error loading expense data:', err);
            setError(err.message);
            toast({
                title: 'Error Loading Data',
                description: err.message,
                variant: 'destructive',
            });
        } finally {
            setIsLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        refreshData();
    }, [refreshData]);

    const handleCreateNew = () => {
        setEditingExpense(null);
        setShowForm(true);
    };

    const handleEdit = (expense) => {
        setEditingExpense(expense);
        setShowForm(true);
    };

    const handleDelete = async (expenseId) => {
        try {
            await Expense.delete(expenseId);
            toast({
                title: "Success",
                description: "Expense deleted successfully.",
            });
            refreshData();
        } catch (error) {
            console.error("Error deleting expense:", error);
            toast({
                title: "Error Deleting Expense",
                description: `Failed to delete the expense. ${error.message || ''}`,
                variant: "destructive",
            });
        }
    };
    
    const handleFormClose = () => {
        setShowForm(false);
        setEditingExpense(null);
    };
    
    const handleFormSuccess = () => {
        setShowForm(false);
        setEditingExpense(null);
        refreshData();
    };

    const handleSaveExpense = async (expenseData) => {
        try {
            const user = await User.me();
            if (!user?.company_id) {
                throw new Error("User company information not found.");
            }

            const payloadWithCompany = { ...expenseData, company_id: user.company_id };

            let savedExpense;
            if (editingExpense) {
                await Expense.update(editingExpense.id, payloadWithCompany);
                savedExpense = { ...editingExpense, ...payloadWithCompany };
            } else {
                savedExpense = await Expense.create(payloadWithCompany);
            }
            
            try {
                await TransactionAutomationService.onExpenseCreated(savedExpense);
            } catch (automationError) {
                console.warn('Journal entry creation failed after expense save:', automationError);
                toast({title: "Automation Warning", description: "Expense saved, but journal entries failed to create automatically.", variant: "destructive"});
            }

            toast({
                title: "Success",
                description: editingExpense ? "Expense updated successfully." : "Expense created successfully.",
            });

            handleFormSuccess();
        } catch (error) {
            console.error("Error saving expense:", error);
            toast({
                title: "Error Saving Expense",
                description: `Failed to save the expense. ${error.message || ''}`,
                variant: "destructive",
            });
        }
    };
    
    const handleAiSuccess = () => {
        setIsAiSheetOpen(false);
        refreshData();
        toast({ title: "Success", description: "AI successfully created your expense." });
    };
    
    const handleExport = async () => {
        toast({ title: "Preparing Export", description: "Your expense data is being exported to Excel..." });
        try {
            const { data: exportBlob, error: exportError } = await exportSalesData({ export_type: 'expenses' });
            if (exportError) throw new Error(exportError);
            const blob = new Blob([new Uint8Array(exportBlob.data)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'expenses.xlsx';
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
            toast({ title: "Export Successful", description: "Expense data has been exported." });
        } catch (err) {
            console.error("Export failed:", err);
            toast({ title: "Export Failed", description: err.message, variant: "destructive" });
        }
    };

    const handlePayNow = (expense) => {
        setSelectedExpenseForPayment(expense);
        setIsPaymentModalOpen(true);
    };

    if (isLoading) {
        return (
            <PrerequisiteChecker requiresAccounts={true}>
                <div className="min-h-screen bg-neu-base p-6 flex flex-col items-center justify-center">
                    <div className="w-16 h-16 neu-button rounded-3xl flex items-center justify-center animate-bounce">
                        <Receipt className="w-8 h-8 text-neu-accent" />
                    </div>
                    <p className="text-neu-text-primary mt-4 text-lg">Loading expenses...</p>
                </div>
            </PrerequisiteChecker>
        );
    }

    return (
        <PrerequisiteChecker requiresAccounts={true}>
            <div className="p-6 bg-neu-base min-h-screen">
                <motion.div 
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="max-w-7xl mx-auto"
                >
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
                        <div className="flex items-center gap-4">
                            <div className="w-16 h-16 neu-button rounded-3xl flex items-center justify-center">
                                <Receipt className="w-8 h-8 text-neu-accent" />
                            </div>
                            <div>
                                <h1 className="text-4xl font-bold text-neu-text-primary">Expenses</h1>
                                <p className="text-neu-text-secondary text-lg mt-2">
                                    Track and manage all your business expenditures.
                                </p>
                            </div>
                        </div>
                        <div className="flex gap-2 flex-wrap justify-end">
                            <Button variant="outline" onClick={() => setIsAiSheetOpen(true)} className="neu-button-interactive">
                                <ScanLine className="w-4 h-4 mr-2" />
                                Scan with AI
                            </Button>
                            <Button variant="outline" onClick={handleExport} className="neu-button-interactive">
                                <Download className="w-4 h-4 mr-2" />
                                Export
                            </Button>
                            <Button 
                                onClick={handleCreateNew} 
                                className="neu-button-interactive px-6 py-4 rounded-2xl font-medium transition-all duration-200"
                            >
                                <Plus className="w-5 h-5 mr-2" />
                                New Expense
                            </Button>
                        </div>
                    </div>

                    {error && (
                        <div className="neu-card p-4 text-center bg-red-50 text-red-700 rounded-md shadow-inner flex items-center justify-center gap-2">
                            <AlertCircle className="w-5 h-5" />
                            <p className="font-medium">{error}</p>
                            <Button onClick={refreshData} className="ml-4 neu-button-interactive-small">
                                Try Again
                            </Button>
                        </div>
                    )}
                    
                    <div className="neu-card p-2">
                        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                            <TabsList className="grid w-full grid-cols-3 neu-inset p-1 rounded-2xl mb-6">
                                <TabsTrigger value="expenses" className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all">
                                    <Receipt className="w-4 h-4 mr-2"/>
                                    Expenses
                                </TabsTrigger>
                                <TabsTrigger value="purchase_orders" className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all">
                                    <ShoppingCart className="w-4 h-4 mr-2"/>
                                    Purchase Orders
                                </TabsTrigger>
                                <TabsTrigger value="suppliers" className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all">
                                    <Building2 className="w-4 h-4 mr-2"/>
                                    Suppliers
                                </TabsTrigger>
                            </TabsList>

                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={activeTab}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    transition={{ duration: 0.2 }}
                                    className="mt-6"
                                >
                                    <TabsContent value="expenses">
                                        <ExpenseList 
                                            expenses={data.expenses || []} 
                                            suppliers={data.suppliers || []} 
                                            onEdit={handleEdit} 
                                            onDelete={handleDelete} 
                                            onPayNow={handlePayNow} 
                                            onRefresh={refreshData}
                                            isLoading={isLoading}
                                        />
                                    </TabsContent>
                                    <TabsContent value="purchase_orders">
                                        <PurchaseOrdersTab 
                                            purchaseOrders={data.purchaseOrders || []} 
                                            suppliers={data.suppliers || []}
                                            items={data.items || []}
                                            onRefresh={refreshData}
                                            isLoading={isLoading}
                                        />
                                    </TabsContent>
                                    <TabsContent value="suppliers">
                                        <SuppliersTab 
                                            suppliers={data.suppliers || []} 
                                            expenses={data.expenses || []} 
                                            onRefresh={refreshData}
                                            isLoading={isLoading}
                                            onSupplierUpdate={refreshData}
                                        />
                                    </TabsContent>
                                </motion.div>
                            </AnimatePresence>
                        </Tabs>
                    </div>
                </motion.div>
            </div>

            <Sheet open={isAiSheetOpen} onOpenChange={setIsAiSheetOpen}>
                <SheetContent className="sm:max-w-lg">
                    <SheetHeader>
                        <SheetTitle>AI Expense Scanner</SheetTitle>
                        <SheetDescription>
                            Upload a receipt or invoice, and let AI automatically extract the details.
                        </SheetDescription>
                    </SheetHeader>
                    <AiExpenseCreator suppliers={data.suppliers || []} onSuccess={handleAiSuccess} />
                </SheetContent>
            </Sheet>

            <Sheet open={showForm} onOpenChange={setShowForm}>
                <SheetContent className="sm:max-w-lg">
                    <SheetHeader>
                        <SheetTitle>{editingExpense ? "Edit Expense" : "New Expense"}</SheetTitle>
                        <SheetDescription>
                            {editingExpense ? "Update the details for this expense." : "Fill in the details for your new expense."}
                        </SheetDescription>
                    </SheetHeader>
                    <ExpenseForm 
                        expense={editingExpense} 
                        suppliers={data.suppliers || []} 
                        onSave={handleSaveExpense}
                        onCancel={handleFormClose}
                    />
                </SheetContent>
            </Sheet>
            
            <EWalletPaymentModal
                isOpen={isPaymentModalOpen}
                onOpenChange={setIsPaymentModalOpen}
                expense={selectedExpenseForPayment}
                onPaymentSuccess={() => {
                    setIsPaymentModalOpen(false);
                    refreshData();
                    toast({ title: "Payment Successful", description: "Expense marked as paid." });
                }}
            />
        </PrerequisiteChecker>
    );
}