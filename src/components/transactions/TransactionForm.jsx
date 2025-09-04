
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Plus, X, Save, Calculator } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { Alert, AlertDescription } from '@/components/ui/alert';

export default function TransactionForm({ transaction, accounts, onSubmit, onCancel }) {
    const [formData, setFormData] = useState({
        transaction_date: transaction?.transaction_date || new Date().toISOString().split('T')[0],
        reference_number: transaction?.reference_number || '',
        description: transaction?.description || '',
        total_amount: transaction?.total_amount || 0,
        currency: transaction?.currency || 'KES',
        transaction_type: transaction?.transaction_type || 'journal',
        journal_entries: transaction?.journal_entries || [
            { account_code: '', account_name: '', debit_amount: 0, credit_amount: 0, description: '' },
            { account_code: '', account_name: '', debit_amount: 0, credit_amount: 0, description: '' }
        ]
    });

    const [useManualEntry, setUseManualEntry] = useState(true);
    const { toast } = useToast();

    // Calculate totals for validation
    const totalDebits = formData.journal_entries.reduce((sum, entry) => sum + (parseFloat(entry.debit_amount) || 0), 0);
    const totalCredits = formData.journal_entries.reduce((sum, entry) => sum + (parseFloat(entry.credit_amount) || 0), 0);
    const isBalanced = Math.abs(totalDebits - totalCredits) < 0.01;

    // Auto-generate reference number if not provided
    useEffect(() => {
        if (!formData.reference_number && !transaction) {
            const timestamp = Date.now().toString().slice(-6);
            setFormData(prev => ({
                ...prev,
                reference_number: `JE${timestamp}`
            }));
        }
    }, [formData.reference_number, transaction]);

    const handleJournalEntryChange = (index, field, value) => {
        const updatedEntries = [...formData.journal_entries];
        updatedEntries[index][field] = value;

        // Auto-fill account name when account code is selected
        if (field === 'account_code' && Array.isArray(accounts)) {
            const selectedAccount = accounts.find(acc => acc.account_code === value);
            if (selectedAccount) {
                updatedEntries[index].account_name = selectedAccount.account_name;
            }
        }

        setFormData({ ...formData, journal_entries: updatedEntries });
    };

    const addJournalEntry = () => {
        setFormData({
            ...formData,
            journal_entries: [
                ...formData.journal_entries,
                { account_code: '', account_name: '', debit_amount: 0, credit_amount: 0, description: '' }
            ]
        });
    };

    const removeJournalEntry = (index) => {
        if (formData.journal_entries.length <= 2) {
            toast({
                title: "Cannot Remove",
                description: "A journal entry must have at least 2 lines (minimum for double-entry).",
                variant: "destructive"
            });
            return;
        }
        
        const updatedEntries = formData.journal_entries.filter((_, i) => i !== index);
        setFormData({ ...formData, journal_entries: updatedEntries });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        
        // Validation
        if (!isBalanced) {
            toast({
                title: "Entry Not Balanced",
                description: "Total debits must equal total credits for proper double-entry accounting.",
                variant: "destructive"
            });
            return;
        }

        if (formData.journal_entries.length < 2) {
            toast({
                title: "Insufficient Entries",
                description: "A transaction must have at least 2 journal entries.",
                variant: "destructive"
            });
            return;
        }

        // Check that all entries have account codes
        const hasEmptyAccounts = formData.journal_entries.some(entry => !entry.account_code);
        if (hasEmptyAccounts) {
            toast({
                title: "Missing Account Codes",
                description: "All journal entries must have an account code selected.",
                variant: "destructive"
            });
            return;
        }

        // Update total amount to match journal entries
        const updatedFormData = {
            ...formData,
            total_amount: totalDebits // Use debits total as transaction amount
        };

        onSubmit(updatedFormData);
    };

    return (
        <Card className="w-full max-w-4xl mx-auto">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Calculator className="w-5 h-5" />
                    {transaction ? 'Edit Transaction' : 'New Journal Entry'}
                </CardTitle>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Basic Transaction Details */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <Label htmlFor="transaction_date">Transaction Date</Label>
                            <Input
                                id="transaction_date"
                                type="date"
                                value={formData.transaction_date}
                                onChange={(e) => setFormData({ ...formData, transaction_date: e.target.value })}
                                required
                            />
                        </div>
                        <div>
                            <Label htmlFor="reference_number">Reference Number</Label>
                            <Input
                                id="reference_number"
                                value={formData.reference_number}
                                onChange={(e) => setFormData({ ...formData, reference_number: e.target.value })}
                                placeholder="AUTO"
                                required
                            />
                        </div>
                        <div>
                            <Label htmlFor="transaction_type">Transaction Type</Label>
                            <Select 
                                value={formData.transaction_type} 
                                onValueChange={(value) => setFormData({ ...formData, transaction_type: value })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="journal">Journal Entry</SelectItem>
                                    <SelectItem value="adjustment">Adjustment</SelectItem>
                                    <SelectItem value="sale">Sale</SelectItem>
                                    <SelectItem value="purchase">Purchase</SelectItem>
                                    <SelectItem value="expense">Expense</SelectItem>
                                    <SelectItem value="payment">Payment</SelectItem>
                                    <SelectItem value="receipt">Receipt</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div>
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                            id="description"
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            placeholder="Enter transaction description..."
                            required
                        />
                    </div>

                    {/* Double-Entry Journal Entries */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-medium">Journal Entries (Double-Entry)</h3>
                            <Button type="button" onClick={addJournalEntry} size="sm" variant="outline">
                                <Plus className="w-4 h-4 mr-2" />
                                Add Line
                            </Button>
                        </div>

                        <div className="space-y-3">
                            {formData.journal_entries.map((entry, index) => (
                                <div key={index} className="p-4 border rounded-lg bg-gray-50">
                                    <div className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
                                        <div className="md:col-span-2">
                                            <Label>Account</Label>
                                            <Select 
                                                value={entry.account_code} 
                                                onValueChange={(value) => handleJournalEntryChange(index, 'account_code', value)}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select account..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {Array.isArray(accounts) && accounts.length > 0 ? (
                                                        accounts.map(account => (
                                                            <SelectItem key={account.account_code} value={account.account_code}>
                                                                {account.account_code} - {account.account_name}
                                                            </SelectItem>
                                                        ))
                                                    ) : (
                                                        <SelectItem value="no-accounts" disabled>
                                                            No accounts available
                                                        </SelectItem>
                                                    )}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div>
                                            <Label>Debit Amount</Label>
                                            <Input
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                value={entry.debit_amount}
                                                onChange={(e) => handleJournalEntryChange(index, 'debit_amount', parseFloat(e.target.value) || 0)}
                                                placeholder="0.00"
                                            />
                                        </div>
                                        <div>
                                            <Label>Credit Amount</Label>
                                            <Input
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                value={entry.credit_amount}
                                                onChange={(e) => handleJournalEntryChange(index, 'credit_amount', parseFloat(e.target.value) || 0)}
                                                placeholder="0.00"
                                            />
                                        </div>
                                        <div>
                                            <Label>Description</Label>
                                            <Input
                                                value={entry.description}
                                                onChange={(e) => handleJournalEntryChange(index, 'description', e.target.value)}
                                                placeholder="Entry description"
                                            />
                                        </div>
                                        <div>
                                            {formData.journal_entries.length > 2 && (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => removeJournalEntry(index)}
                                                    className="text-red-600 hover:text-red-700"
                                                >
                                                    <X className="w-4 h-4" />
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Balance Check */}
                        <div className="p-4 bg-blue-50 rounded-lg">
                            <div className="flex justify-between items-center">
                                <div>
                                    <div className="font-medium">Balance Check:</div>
                                    <div className="text-sm text-gray-600">
                                        Debits: KES {totalDebits.toLocaleString()} | Credits: KES {totalCredits.toLocaleString()}
                                    </div>
                                </div>
                                <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                                    isBalanced ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                }`}>
                                    {isBalanced ? '✓ Balanced' : '✗ Out of Balance'}
                                </div>
                            </div>
                        </div>

                        {!isBalanced && (
                            <Alert variant="destructive">
                                <AlertDescription>
                                    The journal entry is out of balance by KES {Math.abs(totalDebits - totalCredits).toLocaleString()}. 
                                    Total debits must equal total credits.
                                </AlertDescription>
                            </Alert>
                        )}
                    </div>

                    {/* Form Actions */}
                    <div className="flex justify-end gap-3 pt-4">
                        <Button type="button" variant="outline" onClick={onCancel}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={!isBalanced}>
                            <Save className="w-4 h-4 mr-2" />
                            {transaction ? 'Update Transaction' : 'Create Transaction'}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
