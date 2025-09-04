
import React, { useState, useEffect } from 'react';
import { BankAccount } from '@/api/entities';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Edit, Trash2, Loader2, Save } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import AuditLogger from '../utils/AuditLogger';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

export default function BankAccountsTab({ bankAccounts, onRefresh }) {
    const { toast } = useToast();

    // State for the dialog (form)
    const [showDialog, setShowDialog] = useState(false);
    // State for the account being edited (null for new account)
    const [editingAccount, setEditingAccount] = useState(null);
    // State for the form data
    const initialFormState = {
        account_type: 'bank', // 'bank', 'mobile_money', 'cash'
        account_name: '',
        bank_name: '',
        account_number: '',
        till_number: '',
        paybill_number: '',
        pochi_la_biashara_number: '',
        currency: 'KES',
        is_default: false,
    };
    const [formState, setFormState] = useState(initialFormState);
    // State for saving loading indicator
    const [isSaving, setIsSaving] = useState(false);

    // Effect to update formState when editingAccount changes
    useEffect(() => {
        if (editingAccount) {
            setFormState({
                ...initialFormState, // Start with a clean slate to ensure all fields are present
                ...editingAccount,
                // Ensure specific fields are present even if null/undefined in editingAccount
                till_number: editingAccount.till_number || '',
                paybill_number: editingAccount.paybill_number || '',
                pochi_la_biashara_number: editingAccount.pochi_la_biashara_number || '',
            });
        } else {
            setFormState(initialFormState);
        }
    }, [editingAccount, showDialog]); // Added showDialog as dependency to reset when dialog opens for new item

    // Generic change handler for inputs
    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormState(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setIsSaving(true);

        const dataToSave = { ...formState };

        // Clean up fields based on account_type before saving
        if (dataToSave.account_type === 'bank') {
            delete dataToSave.till_number;
            delete dataToSave.paybill_number;
            delete dataToSave.pochi_la_biashara_number;
        } else if (dataToSave.account_type === 'mobile_money') {
            delete dataToSave.bank_name;
            delete dataToSave.account_number;
        } else if (dataToSave.account_type === 'cash') {
            delete dataToSave.bank_name;
            delete dataToSave.account_number;
            delete dataToSave.till_number;
            delete dataToSave.paybill_number;
            delete dataToSave.pochi_la_biashara_number;
        }

        try {
            if (editingAccount && editingAccount.id) {
                const updatedAccount = await BankAccount.update(editingAccount.id, dataToSave);
                await AuditLogger.logUpdate('BankAccount', updatedAccount.id, editingAccount, updatedAccount, updatedAccount.account_name);
                toast({ title: "Success", description: "Bank account updated." });
            } else {
                const newAccount = await BankAccount.create(dataToSave);
                await AuditLogger.logCreate('BankAccount', newAccount, newAccount.account_name);
                toast({ title: "Success", description: "Bank account created." });
            }
            setShowDialog(false); // Close dialog
            onRefresh(); // Refresh the list of accounts
        } catch (error) {
            console.error("Error saving bank account:", error);
            toast({ title: "Error", description: "Failed to save bank account.", variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    };

    const handleAddNew = () => {
        setEditingAccount(null); // Clear selected account for new entry
        setShowDialog(true);
    };

    const handleEdit = (account) => {
        setEditingAccount(account);
        setShowDialog(true);
    };

    const handleDelete = async (account) => {
        if (window.confirm(`Are you sure you want to delete the account "${account.account_name}"?`)) {
            try {
                await BankAccount.delete(account.id);
                await AuditLogger.logDelete('BankAccount', account.id, account.account_name);
                toast({ title: "Success", description: "Bank account deleted." });
                onRefresh(); // Refresh the list
            } catch (error) {
                console.error("Error deleting bank account:", error);
                toast({ title: "Error", description: "Failed to delete bank account.", variant: "destructive" });
            }
        }
    };

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Your Bank Accounts</CardTitle>
                <Button onClick={handleAddNew} className="neu-button-interactive">
                    <Plus className="w-4 h-4 mr-2" />Add New Account
                </Button>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Account Name</TableHead>
                            <TableHead>Account Type</TableHead>
                            <TableHead>Details</TableHead>
                            <TableHead>Default</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {bankAccounts && bankAccounts.length > 0 ? (
                            bankAccounts.map(acc => (
                                <TableRow key={acc.id}>
                                    <TableCell className="font-medium">{acc.account_name}</TableCell>
                                    <TableCell className="capitalize">{acc.account_type?.replace('_', ' ') || 'N/A'}</TableCell>
                                    <TableCell>
                                        {acc.account_type === 'bank' && (
                                            <>
                                                {acc.bank_name} - {acc.account_number} ({acc.currency})
                                            </>
                                        )}
                                        {acc.account_type === 'mobile_money' && (
                                            <>
                                                {acc.till_number && `Till: ${acc.till_number}`}
                                                {acc.paybill_number && `PayBill: ${acc.paybill_number}`}
                                                {acc.pochi_la_biashara_number && `Pochi: ${acc.pochi_la_biashara_number}`}
                                                {acc.currency && `(${acc.currency})`}
                                            </>
                                        )}
                                        {acc.account_type === 'cash' && (
                                            <>
                                                Cash Account ({acc.currency})
                                            </>
                                        )}
                                        {!acc.account_type && (
                                            // Fallback for old data or if type is not set
                                            <>
                                                {acc.bank_name} - {acc.account_number} ({acc.currency})
                                            </>
                                        )}
                                    </TableCell>
                                    <TableCell>{acc.is_default ? 'Yes' : 'No'}</TableCell>
                                    <TableCell className="text-right">
                                        <Button variant="ghost" size="icon" onClick={() => handleEdit(acc)}><Edit className="w-4 h-4" /></Button>
                                        <Button variant="ghost" size="icon" onClick={() => handleDelete(acc)} className="text-red-500 hover:text-red-600"><Trash2 className="w-4 h-4" /></Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow><TableCell colSpan="5" className="text-center h-24">No bank accounts set up yet.</TableCell></TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>

            <Dialog open={showDialog} onOpenChange={setShowDialog}>
                <DialogContent className="neu-card">
                    <DialogHeader>
                        <DialogTitle>{editingAccount ? 'Edit' : 'Add'} Bank Account</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleSave} className="space-y-4">
                        <div>
                            <Label htmlFor="account_type">Account Type</Label>
                            <Select
                                value={formState.account_type}
                                onValueChange={(val) => setFormState(prev => ({ ...prev, account_type: val }))}
                                name="account_type"
                            >
                                <SelectTrigger id="account_type" className="neu-inset">
                                    <SelectValue placeholder="Select account type" />
                                </SelectTrigger>
                                <SelectContent className="neu-card">
                                    <SelectItem value="bank">Bank Account</SelectItem>
                                    <SelectItem value="mobile_money">Mobile Money</SelectItem>
                                    <SelectItem value="cash">Cash</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div>
                            <Label htmlFor="account_name">Account Name</Label>
                            <Input
                                id="account_name"
                                name="account_name"
                                value={formState.account_name}
                                onChange={handleChange}
                                className="neu-inset"
                                placeholder="e.g., KCB Business Account"
                                required
                            />
                        </div>

                        {formState.account_type === 'bank' && (
                            <>
                                <div>
                                    <Label htmlFor="bank_name">Bank Name</Label>
                                    <Input
                                        id="bank_name"
                                        name="bank_name"
                                        value={formState.bank_name}
                                        onChange={handleChange}
                                        className="neu-inset"
                                        placeholder="e.g., Kenya Commercial Bank"
                                        required={formState.account_type === 'bank'}
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="account_number">Account Number</Label>
                                    <Input
                                        id="account_number"
                                        name="account_number"
                                        value={formState.account_number}
                                        onChange={handleChange}
                                        className="neu-inset"
                                        placeholder="Your bank account number"
                                        required={formState.account_type === 'bank'}
                                    />
                                </div>
                            </>
                        )}

                        {formState.account_type === 'mobile_money' && (
                            <>
                                <div>
                                    <Label htmlFor="till_number">Till Number</Label>
                                    <Input
                                        id="till_number"
                                        name="till_number"
                                        value={formState.till_number}
                                        onChange={handleChange}
                                        className="neu-inset"
                                        placeholder="e.g., 123456"
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="paybill_number">PayBill Number</Label>
                                    <Input
                                        id="paybill_number"
                                        name="paybill_number"
                                        value={formState.paybill_number}
                                        onChange={handleChange}
                                        className="neu-inset"
                                        placeholder="e.g., 123456"
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="pochi_la_biashara_number">Pochi la Biashara Number</Label>
                                    <Input
                                        id="pochi_la_biashara_number"
                                        name="pochi_la_biashara_number"
                                        value={formState.pochi_la_biashara_number}
                                        onChange={handleChange}
                                        className="neu-inset"
                                        placeholder="e.g., 0712345678"
                                    />
                                </div>
                            </>
                        )}

                        <div>
                            <Label htmlFor="currency">Currency</Label>
                            <Input
                                id="currency"
                                name="currency"
                                value={formState.currency}
                                onChange={handleChange}
                                className="neu-inset"
                                placeholder="e.g., KES"
                                required
                            />
                        </div>

                        <div className="flex items-center space-x-2">
                            <Switch
                                id="is_default"
                                name="is_default"
                                checked={formState.is_default}
                                onCheckedChange={(checked) => setFormState(prev => ({ ...prev, is_default: checked }))}
                            />
                            <Label htmlFor="is_default">Set as default account</Label>
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="ghost" onClick={() => setShowDialog(false)} className="neu-button">Cancel</Button>
                            <Button type="submit" disabled={isSaving} className="neu-button-interactive">
                                {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                                Save Account
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </Card>
    );
}
