
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea"; 
import { Plus, Minus, AlertTriangle, Calculator } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { Transaction } from "@/api/entities"; 
import { Account } from "@/api/entities";
import { User } from "@/api/entities";
import ChartOfAccountsService from "../services/ChartOfAccountsService";
import TransactionService from '../services/TransactionService'; 

export default function JournalEntryForm({ onSave, onCancel }) { // Changed props to match usage
    const [formData, setFormData] = useState({
        transaction_date: new Date().toISOString().split('T')[0],
        description: '',
        reference_number: '',
        journal_entries: [
            { account_code: '', account_name: '', debit: 0, credit: 0, description: '' }, 
            { account_code: '', account_name: '', debit: 0, credit: 0, description: '' }
        ]
    });
    const [accounts, setAccounts] = useState([]);
    const [isLoading, setIsLoading] = useState(false); 
    const [balanceCheck, setBalanceCheck] = useState({ balanced: true, difference: 0, totalDebits: 0, totalCredits: 0 }); 
    const { toast } = useToast();

    useEffect(() => {
        loadAccounts();
        generateReferenceNumber();
    }, []);

    // Effect to re-check balance whenever journal entries change
    useEffect(() => {
        checkBalance();
    }, [formData.journal_entries]);

    const loadAccounts = async () => {
        try {
            const user = await User.me();
            if (!user?.email || !user?.company_id) {
                console.warn('User or company_id not available');
                return;
            }

            let userAccounts = await Account.filter({ company_id: user.company_id });

            if (!userAccounts || userAccounts.length === 0) {
                console.log("No accounts found, initializing chart of accounts...");
                try {
                    const initResult = await ChartOfAccountsService.initializeChartOfAccounts();
                    if (initResult.success && initResult.accounts) {
                        userAccounts = initResult.accounts;
                        toast({
                            title: "Chart of Accounts Initialized",
                            description: "Standard accounting structure has been set up for your company."
                        });
                    }
                } catch (initError) {
                    console.error('Failed to initialize chart of accounts:', initError);
                    // Fallback to basic accounts if initialization fails
                    const basicAccounts = [
                        { account_code: '1000', account_name: 'Cash and Bank', account_type: 'asset' },
                        { account_code: '1200', account_name: 'Accounts Receivable', account_type: 'asset' },
                        { account_code: '2000', account_name: 'Accounts Payable', account_type: 'liability' },
                        { account_code: '3000', account_name: 'Owner\'s Equity', account_type: 'equity' },
                        { account_code: '4000', account_name: 'Revenue', account_type: 'revenue' },
                        { account_code: '5000', account_name: 'Expenses', account_type: 'expense' }
                    ];

                    for (const account of basicAccounts) {
                        try {
                            await Account.create({
                                ...account,
                                company_id: user.company_id,
                                balance: 0
                            });
                        } catch (createError) {
                            console.warn('Failed to create basic account:', account.account_name, createError);
                        }
                    }

                    userAccounts = await Account.filter({ company_id: user.company_id });
                }
            }

            const validAccounts = Array.isArray(userAccounts) ? userAccounts.filter(acc =>
                acc && acc.account_code && acc.account_name
            ) : [];

            setAccounts(validAccounts);

            if (validAccounts.length === 0) {
                toast({
                    title: 'No Accounts Available',
                    description: 'Please set up your chart of accounts first.',
                    variant: 'destructive'
                });
            }
        } catch (error) {
            console.error('Error loading accounts:', error);
            setAccounts([]);
            toast({
                title: 'Error Loading Accounts',
                description: `Failed to load chart of accounts: ${error.message}`,
                variant: 'destructive'
            });
        }
    };

    const generateReferenceNumber = () => {
        const timestamp = Date.now().toString().slice(-6);
        setFormData(prev => ({ ...prev, reference_number: `JE-${timestamp}` }));
    };

    const checkBalance = () => {
        const totalDebits = formData.journal_entries.reduce((sum, entry) => sum + (parseFloat(entry.debit) || 0), 0);
        const totalCredits = formData.journal_entries.reduce((sum, entry) => sum + (parseFloat(entry.credit) || 0), 0);
        const difference = totalDebits - totalCredits;

        setBalanceCheck({
            balanced: Math.abs(difference) < 0.01,
            difference: difference,
            totalDebits,
            totalCredits
        });
    };

    const handleAccountSelect = (index, accountCode) => {
        const selectedAccount = accounts.find(acc => acc.account_code === accountCode);
        const updatedEntries = [...formData.journal_entries];
        updatedEntries[index] = {
            ...updatedEntries[index],
            account_code: accountCode,
            account_name: selectedAccount ? selectedAccount.account_name : ''
        };
        setFormData({ ...formData, journal_entries: updatedEntries });
    };

    const handleEntryChange = (index, field, value) => {
        const updatedEntries = [...formData.journal_entries];
        updatedEntries[index][field] = value;

        // If entering a debit, clear credit and vice versa
        if (field === 'debit') {
            updatedEntries[index].credit = 0;
        } else if (field === 'credit') {
            updatedEntries[index].debit = 0;
        }

        setFormData({ ...formData, journal_entries: updatedEntries });
    };

    const addJournalEntry = () => {
        setFormData({
            ...formData,
            journal_entries: [
                ...formData.journal_entries,
                { account_code: '', account_name: '', debit: 0, credit: 0, description: '' }
            ]
        });
    };

    const removeJournalEntry = (index) => {
        if (formData.journal_entries.length > 2) {
            const updatedEntries = formData.journal_entries.filter((_, i) => i !== index);
            setFormData({ ...formData, journal_entries: updatedEntries });
        }
    };

    const handleSubmit = async (e) => { 
        e.preventDefault(); 

        // Validate entries - must have an account code and a non-zero amount (debit or credit)
        const validEntries = formData.journal_entries.filter(entry =>
            entry.account_code && (parseFloat(entry.debit) > 0 || parseFloat(entry.credit) > 0)
        );

        if (validEntries.length < 2) {
            toast({
                title: "Invalid Entries",
                description: "A journal entry must have at least two valid lines with accounts and amounts.",
                variant: "destructive"
            });
            return;
        }

        // Check if debits equal credits
        const totalDebits = validEntries.reduce((sum, entry) => sum + (parseFloat(entry.debit) || 0), 0);
        const totalCredits = validEntries.reduce((sum, entry) => sum + (parseFloat(entry.credit) || 0), 0);

        if (Math.abs(totalDebits - totalCredits) > 0.01) {
            toast({
                title: "Unbalanced Entry",
                description: `Total debits (KES ${totalDebits.toFixed(2)}) must equal total credits (KES ${totalCredits.toFixed(2)}). Difference: KES ${(totalDebits - totalCredits).toFixed(2)}`,
                variant: "destructive"
            });
            return;
        }

        setIsLoading(true); 
        try {
            // CRITICAL FIX: Use TransactionService to create journal transaction that updates ledger
            await TransactionService.createJournalTransaction(
                formData.transaction_date,
                formData.description,
                validEntries.map(entry => ({
                    account_code: entry.account_code,
                    // Rely on entry.account_name being populated from handleAccountSelect, or look it up if null
                    account_name: entry.account_name || accounts.find(acc => acc.account_code === entry.account_code)?.account_name || '',
                    debit_amount: parseFloat(entry.debit) || 0,
                    credit_amount: parseFloat(entry.credit) || 0,
                    description: entry.description || formData.description 
                })),
                'journal_entry' 
            );

            toast({
                title: "Success",
                description: "Journal entry created and added to transaction ledger."
            });

            onSave?.(); // Call onSave prop which handles closing and refreshing

            // Reset form
            setFormData({
                transaction_date: new Date().toISOString().split('T')[0],
                description: '',
                reference_number: '',
                journal_entries: [
                    { account_code: '', account_name: '', debit: 0, credit: 0, description: '' },
                    { account_code: '', account_name: '', debit: 0, credit: 0, description: '' }
                ]
            });

        } catch (error) {
            console.error('Error creating journal entry:', error);
            toast({
                title: "Error",
                description: `Failed to create journal entry: ${error.message}`,
                variant: "destructive"
            });
        } finally {
            setIsLoading(false); 
        }
    };

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Calculator className="w-5 h-5" />
                    Journal Entry
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <form onSubmit={handleSubmit}> 
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <Label htmlFor="date">Date</Label>
                            <Input
                                id="date"
                                type="date"
                                value={formData.transaction_date}
                                onChange={(e) => setFormData({ ...formData, transaction_date: e.target.value })}
                            />
                        </div>
                        <div>
                            <Label htmlFor="reference">Reference</Label>
                            <Input
                                id="reference"
                                value={formData.reference_number}
                                onChange={(e) => setFormData({ ...formData, reference_number: e.target.value })}
                            />
                        </div>
                        <div>
                            <Label htmlFor="description">Description</Label>
                            <Input
                                id="description"
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                placeholder="Journal entry description"
                            />
                        </div>
                    </div>

                    <div className="space-y-4 mt-6">
                        <div className="grid grid-cols-12 gap-2 text-sm font-medium text-gray-700">
                            <div className="col-span-3">Account</div>
                            <div className="col-span-4">Description</div>
                            <div className="col-span-2">Debit</div>
                            <div className="col-span-2">Credit</div>
                            <div className="col-span-1"></div>
                        </div>

                        {formData.journal_entries.map((entry, index) => (
                            <div key={index} className="grid grid-cols-12 gap-2 items-center">
                                <div className="col-span-3">
                                    <Select
                                        value={entry.account_code}
                                        onValueChange={(value) => handleAccountSelect(index, value)}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select account..." />
                                        </SelectTrigger>
                                        <SelectContent className="max-h-60">
                                            {Array.isArray(accounts) && accounts.length > 0 ? (
                                                accounts.map(account => (
                                                    <SelectItem key={account.id || account.account_code} value={account.account_code}>
                                                        {account.account_code} - {account.account_name}
                                                    </SelectItem>
                                                ))
                                            ) : (
                                                <SelectItem value={null} disabled> 
                                                    {accounts.length === 0 ? 'Loading accounts...' : 'No accounts available'}
                                                </SelectItem>
                                            )}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="col-span-4">
                                    <Input
                                        placeholder="Entry description"
                                        value={entry.description}
                                        onChange={(e) => handleEntryChange(index, 'description', e.target.value)}
                                    />
                                </div>
                                <div className="col-span-2">
                                    <Input
                                        type="number"
                                        step="0.01"
                                        placeholder="0.00"
                                        value={entry.debit || ''}
                                        onChange={(e) => handleEntryChange(index, 'debit', parseFloat(e.target.value) || 0)}
                                    />
                                </div>
                                <div className="col-span-2">
                                    <Input
                                        type="number"
                                        step="0.01"
                                        placeholder="0.00"
                                        value={entry.credit || ''}
                                        onChange={(e) => handleEntryChange(index, 'credit', parseFloat(e.target.value) || 0)}
                                    />
                                </div>
                                <div className="col-span-1">
                                    {formData.journal_entries.length > 2 && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => removeJournalEntry(index)}
                                        >
                                            <Minus className="w-4 h-4" />
                                        </Button>
                                    )}
                                </div>
                            </div>
                        ))}

                        <Button type="button" variant="outline" onClick={addJournalEntry}>
                            <Plus className="w-4 h-4 mr-2" />
                            Add Line
                        </Button>
                    </div>

                    <div className="border-t pt-4 mt-6">
                        <div className="grid grid-cols-12 gap-2 text-sm font-medium">
                            <div className="col-span-7 text-right">Totals</div>
                            <div className="col-span-2 text-right">
                                KES {balanceCheck.totalDebits?.toFixed(2) || '0.00'}
                            </div>
                            <div className="col-span-2 text-right">
                                KES {balanceCheck.totalCredits?.toFixed(2) || '0.00'}
                            </div>
                            <div className="col-span-1"></div>
                        </div>

                        {!balanceCheck.balanced && (
                            <div className="flex items-center gap-2 mt-2 text-red-600 text-sm">
                                <AlertTriangle className="w-4 h-4" />
                                Out of balance by KES {Math.abs(balanceCheck.difference).toFixed(2)}
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end gap-3 mt-6">
                        <Button type="button" variant="outline" onClick={onCancel}> {/* Use onCancel prop */}
                            Cancel
                        </Button>
                        <Button
                            type="submit" 
                            disabled={isLoading || !balanceCheck.balanced || balanceCheck.totalDebits === 0} 
                            className="neu-button-interactive"
                        >
                            {isLoading ? 'Creating...' : 'Create Entry'}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
