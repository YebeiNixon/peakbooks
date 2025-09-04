import React, { useState, useEffect } from 'react';
import { BankAccount } from '@/api/entities';
import { User } from '@/api/entities';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/use-toast';
import { Plus, Edit, Trash2, Building2, Smartphone, Wallet, DollarSign } from 'lucide-react';

export default function BankAccountsTab() {
    const [bankAccounts, setBankAccounts] = useState([]);
    const [user, setUser] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [editingAccount, setEditingAccount] = useState(null);
    const [formData, setFormData] = useState({
        account_name: '',
        account_type: 'bank',
        bank_name: '',
        account_number: '',
        till_number: '',
        paybill_number: '',
        pochi_la_biashara_number: '',
        currency: 'KES',
        current_balance: 0,
        is_default: false,
        is_active: true
    });
    const { toast } = useToast();

    useEffect(() => {
        const loadInitialData = async () => {
            const currentUser = await User.me();
            setUser(currentUser);
            loadBankAccounts(currentUser.company_id);
        };
        loadInitialData();
    }, []);

    const loadBankAccounts = async (companyId) => {
        if (!companyId) return;
        try {
            const accounts = await BankAccount.filter({ company_id: companyId });
            setBankAccounts(accounts);
        } catch (error) {
            console.error('Error loading bank accounts:', error);
            toast({ title: "Error", description: "Failed to load bank accounts.", variant: "destructive" });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const dataToSave = { ...formData, company_id: user.company_id };

            if (editingAccount) {
                await BankAccount.update(editingAccount.id, dataToSave);
                toast({ title: "Success", description: "Account updated successfully." });
            } else {
                await BankAccount.create(dataToSave);
                toast({ title: "Success", description: "Account added successfully." });
            }
            
            setShowForm(false);
            setEditingAccount(null);
            resetForm();
            loadBankAccounts(user.company_id);
        } catch (error) {
            toast({ title: "Error", description: "Failed to save account.", variant: "destructive" });
        }
    };

    const resetForm = () => {
        setFormData({
            account_name: '', account_type: 'bank', bank_name: '', account_number: '',
            till_number: '', paybill_number: '', pochi_la_biashara_number: '',
            currency: 'KES', current_balance: 0, is_default: false, is_active: true
        });
    };

    const handleEdit = (account) => {
        setEditingAccount(account);
        setFormData(account);
        setShowForm(true);
    };

    const handleDelete = async (accountId) => {
        if (window.confirm('Are you sure you want to delete this account?')) {
            try {
                await BankAccount.delete(accountId);
                toast({ title: "Success", description: "Account deleted successfully." });
                loadBankAccounts(user.company_id);
            } catch (error) {
                toast({ title: "Error", description: "Failed to delete account.", variant: "destructive" });
            }
        }
    };

    const getAccountIcon = (type) => {
        switch (type) {
            case 'mobile_money': return <Smartphone className="h-4 w-4" />;
            case 'cash': return <Wallet className="h-4 w-4" />;
            default: return <Building2 className="h-4 w-4" />;
        }
    };

    return (
        <Card className="neu-card">
            <CardHeader>
                <div className="flex justify-between items-center">
                    <CardTitle className="flex items-center gap-2">
                        <DollarSign className="h-5 w-5" />
                        Bank & Mobile Money Accounts
                    </CardTitle>
                    <Button onClick={() => { setEditingAccount(null); resetForm(); setShowForm(true); }} className="neu-button-interactive">
                        <Plus className="h-4 w-4 mr-2" />
                        Add Account
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Account Name</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Details</TableHead>
                            <TableHead>Balance</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {bankAccounts.map(account => (
                            <TableRow key={account.id}>
                                <TableCell className="flex items-center gap-2">
                                    {getAccountIcon(account.account_type)}
                                    <div>
                                        <div className="font-medium">{account.account_name}</div>
                                        {account.is_default && <Badge variant="secondary" className="text-xs">Default</Badge>}
                                    </div>
                                </TableCell>
                                <TableCell className="capitalize">{account.account_type.replace('_', ' ')}</TableCell>
                                <TableCell>
                                    {account.account_type === 'bank' && (
                                        <div>
                                            <div>{account.bank_name}</div>
                                            <div className="text-sm text-gray-500">{account.account_number}</div>
                                        </div>
                                    )}
                                    {account.account_type === 'mobile_money' && (
                                        <div className="text-sm text-gray-500">
                                            {account.till_number && <div>Till: {account.till_number}</div>}
                                            {account.paybill_number && <div>PayBill: {account.paybill_number}</div>}
                                            {account.pochi_la_biashara_number && <div>Pochi: {account.pochi_la_biashara_number}</div>}
                                        </div>
                                    )}
                                    {account.account_type === 'cash' && <div className="text-sm text-gray-500">Cash Account</div>}
                                </TableCell>
                                <TableCell>
                                    {account.currency} {(account.current_balance || 0).toLocaleString()}
                                </TableCell>
                                <TableCell>
                                    <Badge variant={account.is_active ? 'default' : 'secondary'}>
                                        {account.is_active ? 'Active' : 'Inactive'}
                                    </Badge>
                                </TableCell>
                                <TableCell>
                                    <div className="flex gap-2">
                                        <Button variant="ghost" size="sm" onClick={() => handleEdit(account)}><Edit className="h-4 w-4" /></Button>
                                        <Button variant="ghost" size="sm" onClick={() => handleDelete(account.id)} className="text-red-600"><Trash2 className="h-4 w-4" /></Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                        {bankAccounts.length === 0 && (
                            <TableRow><TableCell colSpan={6} className="text-center py-8 text-gray-500">No accounts found. Add your first account.</TableCell></TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>

            <Dialog open={showForm} onOpenChange={setShowForm}>
                <DialogContent className="max-w-md">
                    <DialogHeader><DialogTitle>{editingAccount ? 'Edit Account' : 'Add New Account'}</DialogTitle></DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <Label htmlFor="account_name">Account Name</Label>
                            <Input id="account_name" value={formData.account_name} onChange={(e) => setFormData({...formData, account_name: e.target.value})} placeholder="e.g., KCB Main Account" required />
                        </div>
                        <div>
                            <Label htmlFor="account_type">Account Type</Label>
                            <Select value={formData.account_type} onValueChange={(value) => setFormData({...formData, account_type: value})}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="bank">Bank Account</SelectItem>
                                    <SelectItem value="mobile_money">Mobile Money (M-Pesa)</SelectItem>
                                    <SelectItem value="cash">Cash Account</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        {formData.account_type === 'bank' && (
                            <>
                                <div>
                                    <Label htmlFor="bank_name">Bank Name</Label>
                                    <Input id="bank_name" value={formData.bank_name} onChange={(e) => setFormData({...formData, bank_name: e.target.value})} placeholder="e.g., Kenya Commercial Bank" />
                                </div>
                                <div>
                                    <Label htmlFor="account_number">Account Number</Label>
                                    <Input id="account_number" value={formData.account_number} onChange={(e) => setFormData({...formData, account_number: e.target.value})} placeholder="Account number" />
                                </div>
                            </>
                        )}
                        {formData.account_type === 'mobile_money' && (
                            <>
                                <div>
                                    <Label htmlFor="till_number">Till Number (Optional)</Label>
                                    <Input id="till_number" value={formData.till_number} onChange={(e) => setFormData({...formData, till_number: e.target.value})} placeholder="e.g., 123456" />
                                </div>
                                <div>
                                    <Label htmlFor="paybill_number">PayBill Number (Optional)</Label>
                                    <Input id="paybill_number" value={formData.paybill_number} onChange={(e) => setFormData({...formData, paybill_number: e.target.value})} placeholder="e.g., 400200" />
                                </div>
                                <div>
                                    <Label htmlFor="pochi_la_biashara_number">Pochi la Biashara Number (Optional)</Label>
                                    <Input id="pochi_la_biashara_number" value={formData.pochi_la_biashara_number} onChange={(e) => setFormData({...formData, pochi_la_biashara_number: e.target.value})} placeholder="e.g., 0712345678" />
                                </div>
                            </>
                        )}
                        <div>
                            <Label htmlFor="current_balance">Opening Balance</Label>
                            <Input id="current_balance" type="number" step="0.01" value={formData.current_balance} onChange={(e) => setFormData({...formData, current_balance: parseFloat(e.target.value) || 0})} placeholder="0.00" />
                        </div>
                        <div className="flex items-center gap-2">
                            <input type="checkbox" id="is_default" checked={formData.is_default} onChange={(e) => setFormData({...formData, is_default: e.target.checked})} />
                            <Label htmlFor="is_default">Set as default account</Label>
                        </div>
                        <div className="flex justify-end gap-2">
                            <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
                            <Button type="submit">{editingAccount ? 'Update' : 'Add'} Account</Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>
        </Card>
    );
}