
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BankAccount } from '@/api/entities';
import { Expense } from '@/api/entities';
import TransactionService from '../services/TransactionService';
import { useToast } from "@/components/ui/use-toast";
import AuditLogger from '../utils/AuditLogger';

export default function MarkAsPaidModal({ isOpen, onClose, expense, onSuccess }) {
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [selectedBankAccountId, setSelectedBankAccountId] = useState('');
  const [isLoading, setIsLoading] = useState(false); // Renamed from isSaving
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      const loadBankAccounts = async () => {
        try {
          const accounts = await BankAccount.list();
          setBankAccounts(accounts);
          const defaultAccount = accounts.find(acc => acc.is_default);
          if (defaultAccount) {
            setSelectedBankAccountId(defaultAccount.id);
          } else if (accounts.length > 0) {
            setSelectedBankAccountId(accounts[0].id);
          }
        } catch (error) {
          console.error("Failed to load bank accounts", error);
          toast({ title: "Error", description: "Could not load bank accounts.", variant: "destructive" });
        }
      };
      loadBankAccounts();
    }
  }, [isOpen, toast]);

  const handleSubmit = async () => { // Renamed from handleSave
    if (!selectedBankAccountId) {
      toast({ title: "Validation Error", description: "Please select a bank account.", variant: "destructive" });
      return;
    }
    setIsLoading(true);

    try {
      // Prepare the updated expense object with payment details
      const expenseToUpdate = {
        ...expense,
        status: 'paid',
        payment_date: paymentDate,
        bank_account_id: selectedBankAccountId,
        // Add a default payment_method as the UI doesn't provide one
        payment_method: 'Bank Transfer' // Assuming bank transfer for payments from bank accounts
      };

      // 1. Update the expense record with the new status and payment details
      // Note: We're doing a partial update. The existing `expense` prop is stale after this first update.
      // The outline suggested creating `updatedExpense` first, then using it for the update call.
      // This ensures the object passed to service/audit is consistent.
      const initialUpdatedExpense = await Expense.update(expense.id, expenseToUpdate);

      let finalUpdatedExpense = initialUpdatedExpense; // This will hold the expense after potential second update

      // 2. CRITICAL: Create payment transaction (Debit A/P, Credit Cash)
      try {
        // Pass the fully updated expense object (from the first update) to the transaction service
        const paymentTransaction = await TransactionService.createExpensePaymentTransaction(initialUpdatedExpense);
        
        if (paymentTransaction) {
          // If transaction is successful, link its ID to the expense
          finalUpdatedExpense = await Expense.update(expense.id, {
            payment_transaction_id: paymentTransaction.id
          });
        }
      } catch (transactionError) {
        console.warn('Payment recorded but transaction automation failed:', transactionError);
        toast({
          title: "Warning",
          description: `Expense marked paid, but transaction automation failed: ${transactionError.message}. Please check manually.`,
          variant: "destructive",
        });
      }

      await AuditLogger.logUpdate('Expense', expense.id, expense, finalUpdatedExpense, `Paid expense for ${expense.vendor_name}`);
      
      toast({
        title: "Success",
        description: "Expense marked as paid successfully!",
      });

      onSuccess?.(); // Call the success callback
      onClose(); // Close the modal

    } catch (error) {
      console.error("Error marking expense as paid:", error);
      toast({
        title: "Error",
        description: `Failed to mark expense as paid: ${error.message}`,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}> {/* Changed onOpenChange to onClose */}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Mark Expense as Paid</DialogTitle>
          <DialogDescription>
            Record a payment for unpaid expense from '{expense?.vendor_name}'.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Amount to Pay</Label>
            <Input value={`KES ${expense?.amount.toLocaleString()}`} disabled />
          </div>
          <div className="space-y-2">
            <Label htmlFor="payment_date">Payment Date</Label>
            <Input
              id="payment_date"
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bank_account">Pay From Account</Label>
            <Select onValueChange={setSelectedBankAccountId} value={selectedBankAccountId}>
              <SelectTrigger id="bank_account">
                <SelectValue placeholder="Select an account..." />
              </SelectTrigger>
              <SelectContent>
                {bankAccounts.map(account => (
                  <SelectItem key={account.id} value={account.id}>
                    {account.account_name} ({account.bank_name})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>Cancel</Button> {/* Changed onClick and disabled */}
          <Button onClick={handleSubmit} disabled={isLoading}> {/* Changed onClick and disabled */}
            {isLoading ? 'Saving...' : 'Confirm Payment'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
