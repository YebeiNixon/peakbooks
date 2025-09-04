
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import InvoiceForm from '../invoicing/InvoiceForm';
import ExpenseForm from '../expenses/ExpenseForm';
import { Customer } from '@/api/entities';
import { User } from '@/api/entities'; // NEW IMPORT: Required for company_id logic
import { Item } from '@/api/entities'; // NEW IMPORT: Required for handleItemSubmit in outline
import { Expense } from '@/api/entities'; // NEW IMPORT: Required for handleExpenseSubmit in outline

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { Loader2 } from 'lucide-react';

// CustomerCreator component is refactored to be a pure form,
// accepting onSubmit and isSubmitting props from its parent.
const CustomerCreator = ({ onSubmit, isSubmitting }) => { // Modified props
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const { toast } = useToast(); // Keep toast for local form validation feedback

    const handleLocalSave = () => {
        if (!name || !email) {
            toast({ title: "Error", description: "Name and email are required.", variant: "destructive" });
            return;
        }
        // Pass collected data up to the parent component for actual submission logic
        onSubmit({ customer_name: name, contact_email: email });
    };

    return (
        <div className="space-y-4 p-4">
            <div>
                <Label htmlFor="customer-name">Customer Name</Label>
                <Input id="customer-name" value={name} onChange={e => setName(e.target.value)} />
            </div>
            <div>
                <Label htmlFor="customer-email">Email</Label>
                <Input id="customer-email" type="email" value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <Button onClick={handleLocalSave} disabled={isSubmitting}> {/* Use isSubmitting prop from parent */}
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Customer
            </Button>
        </div>
    );
};

export default function QuickAddModal({ open, onOpenChange, initialView = 'invoice' }) {
    const { toast } = useToast();
    const [isSavingGlobally, setIsSavingGlobally] = useState(false); // Global saving state for all submissions within the modal

    // Handler for customer submission, including company_id logic
    const handleCustomerSubmit = async (data) => {
        setIsSavingGlobally(true);
        try {
            // Get current user to include company_id
            const user = await User.me();
            if (!user?.company_id) {
                throw new Error('User company information not found');
            }

            // Add company_id to customer data
            const customerWithCompany = {
                ...data,
                company_id: user.company_id
            };

            await Customer.create(customerWithCompany);
            toast({ title: "Success", description: "Customer created successfully." });
            onOpenChange(false); // Close modal on success
        } catch (error) {
            console.error('Error creating customer:', error);
            toast({
                title: "Error",
                description: error.message || "Failed to create customer.",
                variant: "destructive"
            });
        } finally {
            setIsSavingGlobally(false);
        }
    };

    // Handler for item submission, including company_id logic
    const handleItemSubmit = async (data) => {
        setIsSavingGlobally(true);
        try {
            // Get current user to include company_id
            const user = await User.me();
            if (!user?.company_id) {
                throw new Error('User company information not found');
            }

            // Add company_id to item data
            const itemWithCompany = {
                ...data,
                company_id: user.company_id
            };

            await Item.create(itemWithCompany);
            toast({ title: "Success", description: "Item created successfully." });
            onOpenChange(false); // Close modal on success
        } catch (error) {
            console.error('Error creating item:', error);
            toast({
                title: "Error",
                description: error.message || "Failed to create item.",
                variant: "destructive"
            });
        } finally {
            setIsSavingGlobally(false);
        }
    };

    // Handler for expense submission, including company_id and branch_id logic
    const handleExpenseSubmit = async (data) => {
        setIsSavingGlobally(true);
        try {
            // Get current user to include company_id
            const user = await User.me();
            if (!user?.company_id) {
                throw new Error('User company information not found');
            }

            // Add company_id and branch_id to expense data
            const expenseWithCompany = {
                ...data,
                company_id: user.company_id,
                branch_id: user.company_id // Use company_id as default branch for now
            };

            await Expense.create(expenseWithCompany);
            toast({ title: "Success", description: "Expense recorded successfully." });
            onOpenChange(false); // Close modal on success
        } catch (error) {
            console.error('Error creating expense:', error);
            toast({
                title: "Error",
                description: error.message || "Failed to create expense.",
                variant: "destructive"
            });
        } finally {
            setIsSavingGlobally(false);
        }
    };

    // The original handleSuccess is now replaced by the direct onOpenChange(false) calls in the new submit handlers.

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                    <DialogTitle>Quick Add</DialogTitle>
                    <DialogDescription>
                        Quickly create a new invoice, expense, or customer.
                    </DialogDescription>
                </DialogHeader>
                <Tabs defaultValue={initialView} className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="invoice">Invoice</TabsTrigger>
                        <TabsTrigger value="expense">Expense</TabsTrigger>
                        <TabsTrigger value="customer">Customer</TabsTrigger>
                    </TabsList>
                    <TabsContent value="invoice">
                        {/* We need to pass props to InvoiceForm. This might require fetching data. */}
                        {/* For now, this is a placeholder. A full implementation needs customer/item data. */}
                        <div className="p-4 text-center">
                            <p>Invoice form would be here.</p>
                            {/* Example of how InvoiceForm would use the new handlers: */}
                            {/* <InvoiceForm onSubmit={handleInvoiceSubmit} isSubmitting={isSavingGlobally} onCancel={() => onOpenChange(false)} /> */}
                        </div>
                    </TabsContent>
                    <TabsContent value="expense">
                        <div className="p-4 text-center">
                            <p>Expense form would be here.</p>
                             {/* Example of how ExpenseForm would use the new handlers: */}
                             {/* <ExpenseForm onSubmit={handleExpenseSubmit} isSubmitting={isSavingGlobally} onCancel={() => onOpenChange(false)} /> */}
                        </div>
                    </TabsContent>
                    <TabsContent value="customer">
                        {/* Pass the global submit handler and saving state to CustomerCreator */}
                        <CustomerCreator onSubmit={handleCustomerSubmit} isSubmitting={isSavingGlobally} />
                    </TabsContent>
                </Tabs>
            </DialogContent>
        </Dialog>
    );
}
