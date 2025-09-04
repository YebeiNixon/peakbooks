
import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Account } from '@/api/entities';
import { OpeningBalance } from '@/api/entities';
import { Transaction } from '@/api/entities';
import { User } from '@/api/entities';
import { useToast } from "@/components/ui/use-toast";
import { Save, Upload, Download, AlertTriangle, CheckCircle } from "lucide-react";

export default function OpeningBalancesSetup() {
    const [accounts, setAccounts] = useState([]);
    const [openingBalances, setOpeningBalances] = useState({});
    const [balanceDate, setBalanceDate] = useState(new Date().getFullYear() + '-01-01');
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [totalAssets, setTotalAssets] = useState(0);
    const [totalLiabilitiesEquity, setTotalLiabilitiesEquity] = useState(0);
    const [isBalanced, setIsBalanced] = useState(false);
    const { toast } = useToast();

    const loadAccountsAndBalances = useCallback(async () => {
        try {
            const accountsList = await Account.list();
            const existingBalances = await OpeningBalance.list();
            
            setAccounts(accountsList.sort((a, b) => a.account_code.localeCompare(b.account_code)));
            
            // Convert existing balances to map for easy lookup
            const balancesMap = {};
            existingBalances.forEach(balance => {
                balancesMap[balance.account_id] = balance.opening_balance;
            });
            setOpeningBalances(balancesMap);
            
        } catch (error) {
            console.error('Error loading accounts:', error);
            toast({
                title: "Error",
                description: "Failed to load accounts and balances.",
                variant: "destructive"
            });
        } finally {
            setIsLoading(false);
        }
    }, [toast]); // `toast` is a stable object from useToast, but including it is good practice for linter

    const calculateTotals = useCallback(() => {
        let assets = 0;
        let liabilitiesEquity = 0;

        accounts.forEach(account => {
            const balance = openingBalances[account.id] || 0;
            if (account.account_type === 'asset') {
                assets += balance;
            } else if (['liability', 'equity'].includes(account.account_type)) {
                liabilitiesEquity += balance;
            }
        });

        setTotalAssets(assets);
        setTotalLiabilitiesEquity(liabilitiesEquity);
        // Use a small epsilon for floating point comparison
        setIsBalanced(Math.abs(assets - liabilitiesEquity) < 0.01); 
    }, [accounts, openingBalances]); // Dependencies for calculateTotals

    useEffect(() => {
        loadAccountsAndBalances();
    }, [loadAccountsAndBalances]); // Depend on the memoized loadAccountsAndBalances

    useEffect(() => {
        calculateTotals();
    }, [calculateTotals]); // Depend on the memoized calculateTotals

    const handleBalanceChange = (accountId, value) => {
        const numValue = parseFloat(value) || 0;
        setOpeningBalances(prev => ({
            ...prev,
            [accountId]: numValue
        }));
    };

    const saveOpeningBalances = async () => {
        if (!isBalanced) {
            toast({
                title: "Balance Error",
                description: "Assets must equal Liabilities + Equity before saving.",
                variant: "destructive"
            });
            return;
        }

        setIsSaving(true);
        try {
            const user = await User.me();
            
            // Delete existing opening balances
            const existingBalances = await OpeningBalance.list();
            for (const balance of existingBalances) {
                await OpeningBalance.delete(balance.id);
            }

            // Create new opening balances
            for (const account of accounts) {
                const balance = openingBalances[account.id] || 0;
                if (balance !== 0) { // Only save non-zero balances
                    await OpeningBalance.create({
                        company_id: user.company_id,
                        account_id: account.id,
                        account_code: account.account_code,
                        account_name: account.account_name,
                        opening_balance: balance,
                        balance_date: balanceDate,
                        financial_year: new Date(balanceDate).getFullYear().toString()
                    });
                }
            }

            // Create opening balance transaction for audit trail
            // Determine debit/credit based on account type and balance
            const journalEntries = accounts
                .filter(account => (openingBalances[account.id] || 0) !== 0)
                .map(account => {
                    const balance = openingBalances[account.id] || 0;
                    let debit_amount = 0;
                    let credit_amount = 0;

                    if (['asset', 'expense'].includes(account.account_type)) {
                        debit_amount = balance;
                    } else if (['liability', 'equity', 'revenue'].includes(account.account_type)) {
                        credit_amount = balance;
                    }

                    return {
                        account_code: account.account_code,
                        account_name: account.account_name,
                        debit_amount: debit_amount,
                        credit_amount: credit_amount,
                        description: `Opening balance as at ${balanceDate}`
                    };
                });
            
            // Re-calculate total assets for the transaction as it might have changed if balances were modified after calculateTotals ran last
            // This ensures the total_amount in the transaction matches the sum of debits/credits being posted.
            // A more robust solution might be to pass `totalAssets` from the state if it's always up-to-date,
            // or re-calculate it here specifically for the transaction.
            // For now, assuming totalAssets state is correct due to its useEffect dependency.

            if (journalEntries.length > 0) {
                await Transaction.create({
                    transaction_date: balanceDate,
                    reference_number: `OB-${new Date(balanceDate).getFullYear()}`,
                    description: `Opening balances as at ${balanceDate}`,
                    total_amount: totalAssets, // This implies totalAssets needs to be accurate at time of save
                    currency: 'KES', // Assuming KES as default currency
                    transaction_type: 'journal_entry',
                    journal_entries: journalEntries,
                    status: 'posted'
                });
            }

            toast({
                title: "Success",
                description: "Opening balances saved successfully.",
            });

        } catch (error) {
            console.error('Error saving opening balances:', error);
            toast({
                title: "Error",
                description: "Failed to save opening balances. Please try again.",
                variant: "destructive"
            });
        } finally {
            setIsSaving(false);
        }
    };

    const exportTemplate = () => {
        const csvContent = "Account Code,Account Name,Account Type,Opening Balance\n" +
            accounts.map(account => 
                // Ensure values are properly quoted if they contain commas or newlines
                `"${account.account_code}","${account.account_name}","${account.account_type}",${openingBalances[account.id] || 0}`
            ).join("\n");

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'opening_balances_template.csv';
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
    };

    return (
        <Card className="neu-card">
            <CardHeader>
                <div className="flex justify-between items-center">
                    <div>
                        <CardTitle className="flex items-center gap-2">
                            Opening Balances Setup
                            {isBalanced ? (
                                <Badge className="bg-green-100 text-green-800">
                                    <CheckCircle className="w-3 h-3 mr-1" />
                                    Balanced
                                </Badge>
                            ) : (
                                <Badge className="bg-red-100 text-red-800">
                                    <AlertTriangle className="w-3 h-3 mr-1" />
                                    Out of Balance
                                </Badge>
                            )}
                        </CardTitle>
                        <p className="text-sm text-neu-text-secondary mt-1">
                            Enter your opening balances to migrate from your previous system
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={exportTemplate} size="sm">
                            <Download className="w-4 h-4 mr-2" />
                            Export Template
                        </Button>
                        <Button 
                            onClick={saveOpeningBalances} 
                            disabled={!isBalanced || isSaving}
                            size="sm"
                        >
                            {isSaving ? (
                                <>Loading...</>
                            ) : (
                                <>
                                    <Save className="w-4 h-4 mr-2" />
                                    Save Balances
                                </>
                            )}
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="mb-6 p-4 neu-inset rounded-2xl">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                            <label className="text-sm font-medium text-neu-text-primary mb-2 block">
                                Balance Date
                            </label>
                            <Input
                                type="date"
                                value={balanceDate}
                                onChange={(e) => setBalanceDate(e.target.value)}
                                className="neu-inset"
                            />
                        </div>
                        <div className="text-center">
                            <label className="text-sm font-medium text-neu-text-primary mb-2 block">
                                Total Assets
                            </label>
                            <div className="text-lg font-bold text-neu-text-primary">
                                {totalAssets.toLocaleString()}
                            </div>
                        </div>
                        <div className="text-center">
                            <label className="text-sm font-medium text-neu-text-primary mb-2 block">
                                Liabilities + Equity
                            </label>
                            <div className="text-lg font-bold text-neu-text-primary">
                                {totalLiabilitiesEquity.toLocaleString()}
                            </div>
                        </div>
                        <div className="text-center">
                            <label className="text-sm font-medium text-neu-text-primary mb-2 block">
                                Difference
                            </label>
                            <div className={`text-lg font-bold ${isBalanced ? 'text-green-600' : 'text-red-600'}`}>
                                {Math.abs(totalAssets - totalLiabilitiesEquity).toLocaleString()}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Account Code</TableHead>
                                <TableHead>Account Name</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead className="text-right">Opening Balance</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {accounts.map((account) => (
                                <TableRow key={account.id}>
                                    <TableCell className="font-medium">{account.account_code}</TableCell>
                                    <TableCell>{account.account_name}</TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className="capitalize">
                                            {account.account_type}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        <Input
                                            type="number"
                                            step="0.01"
                                            value={openingBalances[account.id] || ''}
                                            onChange={(e) => handleBalanceChange(account.id, e.target.value)}
                                            className="text-right neu-inset"
                                            placeholder="0.00"
                                        />
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    );
}
