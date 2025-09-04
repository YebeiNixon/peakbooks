
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ArrowRightLeft } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { BankAccount } from '@/api/entities';
import { User } from '@/api/entities';
import TransactionService from '../services/TransactionService';

export default function InterAccountTransferModal({ open, onOpenChange, onSuccess }) {
    const [bankAccounts, setBankAccounts] = useState([]);
    const [formData, setFormData] = useState({
        from_account_id: '',
        to_account_id: '',
        amount: '',
        transfer_date: new Date().toISOString().split('T')[0],
        description: '',
        exchange_rate: 1,
        from_currency: 'KES',
        to_currency: 'KES'
    });
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        if (open) {
            loadBankAccounts();
        } else {
            // Reset form
            setFormData({
                from_account_id: '',
                to_account_id: '',
                amount: '',
                transfer_date: new Date().toISOString().split('T')[0],
                description: '',
                exchange_rate: 1,
                from_currency: 'KES',
                to_currency: 'KES'
            });
        }
    }, [open]);

    const loadBankAccounts = async () => {
        try {
            const accounts = await BankAccount.list();
            setBankAccounts(accounts || []);
        } catch (error) {
            console.error('Error loading bank accounts:', error);
        }
    };

    const handleAccountChange = (accountId, type) => {
        const account = bankAccounts.find(a => a.id === accountId);
        if (account) {
            setFormData(prev => ({
                ...prev,
                [`${type}_account_id`]: accountId,
                [`${type}_currency`]: account.currency || 'KES'
            }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (formData.from_account_id === formData.to_account_id) {
            toast({ title: "Error", description: "From and To accounts must be different.", variant: "destructive" });
            return;
        }

        const amount = parseFloat(formData.amount);
        if (isNaN(amount) || amount <= 0) {
            toast({ title: "Error", description: "Please enter a valid positive amount.", variant: "destructive" });
            return;
        }

        setIsLoading(true);
        try {
            const user = await User.me();
            if (!user || !user.company_id) {
                throw new Error("Could not identify your company. Please log in again.");
            }
            
            const fromAccount = bankAccounts.find(a => a.id === formData.from_account_id);
            const toAccount = bankAccounts.find(a => a.id === formData.to_account_id);

            // CRITICAL FIX: Check if sufficient balance exists
            const currentBalance = fromAccount.current_balance || 0;
            if (currentBalance < amount) {
                toast({ 
                    title: "Insufficient Balance", 
                    description: `Account ${fromAccount.account_name} has balance of ${fromAccount.currency || 'KES'} ${currentBalance.toLocaleString()}. Cannot transfer ${fromAccount.currency || 'KES'} ${amount.toLocaleString()}.`,
                    variant: "destructive" 
                });
                setIsLoading(false);
                return;
            }

            const exchangeRate = parseFloat(formData.exchange_rate);
            const convertedAmount = amount * exchangeRate;

            // Create journal entries for the transfer
            const journalEntries = [
                {
                    account_code: getAccountCode(toAccount),
                    debit: convertedAmount,
                    credit: 0,
                    description: `Transfer from ${fromAccount.account_name}`
                },
                {
                    account_code: getAccountCode(fromAccount),
                    debit: 0,
                    credit: amount,
                    description: `Transfer to ${toAccount.account_name}`
                }
            ];

            // If different currencies, add exchange gain/loss
            if (formData.from_currency !== formData.to_currency && exchangeRate !== 1) {
                const exchangeDiff = convertedAmount - amount;
                if (exchangeDiff !== 0) {
                    journalEntries.push({
                        account_code: exchangeDiff > 0 ? '4200' : '8200', // Interest Income or Foreign Exchange Loss
                        debit: exchangeDiff < 0 ? Math.abs(exchangeDiff) : 0,
                        credit: exchangeDiff > 0 ? exchangeDiff : 0,
                        description: 'Foreign exchange gain/loss'
                    });
                }
            }

            await TransactionService.createJournalTransaction(
                formData.transfer_date,
                formData.description || `Transfer from ${fromAccount.account_name} to ${toAccount.account_name}`,
                journalEntries,
                'transfer'
            );

            // Update bank account balances
            await Promise.all([
                BankAccount.update(formData.from_account_id, { 
                    ...fromAccount,
                    company_id: user.company_id, // Ensure company_id is included
                    current_balance: (fromAccount.current_balance || 0) - amount 
                }),
                BankAccount.update(formData.to_account_id, { 
                    ...toAccount,
                    company_id: user.company_id, // Ensure company_id is included
                    current_balance: (toAccount.current_balance || 0) + convertedAmount 
                })
            ]);

            toast({ title: "Success", description: "Inter-account transfer recorded successfully." });
            onSuccess?.();
            onOpenChange(false);
            
            // Reset form
            setFormData({
                from_account_id: '',
                to_account_id: '',
                amount: '',
                transfer_date: new Date().toISOString().split('T')[0],
                description: '',
                exchange_rate: 1,
                from_currency: 'KES',
                to_currency: 'KES'
            });

        } catch (error) {
            console.error('Error recording transfer:', error);
            toast({
                title: "Error recording transfer",
                description: error.message,
                variant: "destructive"
            });
        } finally {
            setIsLoading(false);
        }
    };

    const getAccountCode = (bankAccount) => {
        switch (bankAccount.account_type) {
            case 'mobile_money': return '1040'; // M-Pesa
            case 'cash': return '1020'; // Petty Cash
            default: return '1030'; // Bank Account
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="neu-card">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <ArrowRightLeft className="w-5 h-5" />
                        Inter-Account Transfer
                    </DialogTitle>
                </DialogHeader>
                
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <Label>From Account</Label>
                            <Select onValueChange={(val) => handleAccountChange(val, 'from')} value={formData.from_account_id}>
                                <SelectTrigger className="neu-inset">
                                    <SelectValue placeholder="Select source account" />
                                </SelectTrigger>
                                <SelectContent className="neu-card">
                                    {bankAccounts.map(acc => (
                                        <SelectItem key={acc.id} value={acc.id}>
                                            {acc.account_name} ({acc.currency})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        
                        <div>
                            <Label>To Account</Label>
                            <Select onValueChange={(val) => handleAccountChange(val, 'to')} value={formData.to_account_id}>
                                <SelectTrigger className="neu-inset">
                                    <SelectValue placeholder="Select destination account" />
                                </SelectTrigger>
                                <SelectContent className="neu-card">
                                    {bankAccounts.map(acc => (
                                        <SelectItem key={acc.id} value={acc.id}>
                                            {acc.account_name} ({acc.currency})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <Label>Amount ({formData.from_currency})</Label>
                            <Input 
                                type="number" 
                                step="0.01"
                                value={formData.amount} 
                                onChange={(e) => setFormData(prev => ({...prev, amount: e.target.value}))}
                                className="neu-inset" 
                                required 
                            />
                        </div>
                        
                        <div>
                            <Label>Transfer Date</Label>
                            <Input 
                                type="date" 
                                value={formData.transfer_date} 
                                onChange={(e) => setFormData(prev => ({...prev, transfer_date: e.target.value}))}
                                className="neu-inset" 
                                required 
                            />
                        </div>
                    </div>
                    
                    {formData.from_currency !== formData.to_currency && (
                        <div>
                            <Label>Exchange Rate (1 {formData.from_currency} = ? {formData.to_currency})</Label>
                            <Input 
                                type="number" 
                                step="0.0001"
                                value={formData.exchange_rate} 
                                onChange={(e) => setFormData(prev => ({...prev, exchange_rate: e.target.value}))}
                                className="neu-inset" 
                                required 
                            />
                        </div>
                    )}
                    
                    <div>
                        <Label>Description (Optional)</Label>
                        <Textarea 
                            value={formData.description} 
                            onChange={(e) => setFormData(prev => ({...prev, description: e.target.value}))}
                            className="neu-inset" 
                            placeholder="e.g., Transfer for operational expenses"
                        />
                    </div>
                    
                    <div className="flex justify-end gap-2 pt-4">
                        <Button 
                            type="button" 
                            variant="ghost" 
                            onClick={() => onOpenChange(false)}
                            className="neu-button"
                        >
                            Cancel
                        </Button>
                        <Button 
                            type="submit" 
                            disabled={isLoading || !formData.from_account_id || !formData.to_account_id || !formData.amount}
                            className="neu-button-interactive"
                        >
                            {isLoading ? 'Recording...' : 'Record Transfer'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
