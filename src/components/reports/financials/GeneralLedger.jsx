import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Download, BookOpen } from "lucide-react";
import { format } from 'date-fns';

// ITEM 3: Restore General Ledger Report
export default function GeneralLedger({ transactions = [], accounts = [], period = 'this_year' }) {
    const [selectedAccount, setSelectedAccount] = useState('all');
    const [ledgerData, setLedgerData] = useState([]);
    const [accountBalance, setAccountBalance] = useState(0);

    useEffect(() => {
        generateLedgerData();
    }, [transactions, accounts, selectedAccount, period]);

    const generateLedgerData = () => {
        let filteredTransactions = transactions || [];
        
        // Filter by period
        const now = new Date();
        filteredTransactions = filteredTransactions.filter(txn => {
            const txnDate = new Date(txn.transaction_date);
            switch (period) {
                case 'this_month':
                    return txnDate.getMonth() === now.getMonth() && txnDate.getFullYear() === now.getFullYear();
                case 'this_quarter':
                    const quarter = Math.floor(now.getMonth() / 3);
                    const txnQuarter = Math.floor(txnDate.getMonth() / 3);
                    return txnQuarter === quarter && txnDate.getFullYear() === now.getFullYear();
                case 'this_year':
                    return txnDate.getFullYear() === now.getFullYear();
                default:
                    return true;
            }
        });

        // Extract journal entries and filter by account if selected
        const entries = [];
        let runningBalance = 0;

        filteredTransactions.forEach(txn => {
            if (txn.journal_entries && Array.isArray(txn.journal_entries)) {
                txn.journal_entries.forEach(entry => {
                    if (selectedAccount === 'all' || entry.account_code === selectedAccount) {
                        entries.push({
                            ...entry,
                            transaction_date: txn.transaction_date,
                            reference_number: txn.reference_number,
                            transaction_description: txn.description,
                            transaction_id: txn.id
                        });
                    }
                });
            }
        });

        // Sort by date
        entries.sort((a, b) => new Date(a.transaction_date) - new Date(b.transaction_date));

        // Calculate running balance
        const entriesWithBalance = entries.map(entry => {
            const debit = parseFloat(entry.debit_amount) || 0;
            const credit = parseFloat(entry.credit_amount) || 0;
            
            // Determine if this is a debit-balance or credit-balance account
            const account = accounts.find(acc => acc.account_code === entry.account_code);
            const normalBalance = account?.normal_balance || 'debit';
            
            if (normalBalance === 'debit') {
                runningBalance += debit - credit;
            } else {
                runningBalance += credit - debit;
            }
            
            return {
                ...entry,
                running_balance: runningBalance
            };
        });

        setLedgerData(entriesWithBalance);
        setAccountBalance(runningBalance);
    };

    const formatCurrency = (amount) => {
        return (amount || 0).toLocaleString('en-US', { 
            minimumFractionDigits: 2,
            maximumFractionDigits: 2 
        });
    };

    const getAccountName = (accountCode) => {
        const account = accounts.find(acc => acc.account_code === accountCode);
        return account ? `${accountCode} - ${account.account_name}` : accountCode;
    };

    const exportToCSV = () => {
        const accountName = selectedAccount === 'all' ? 'All Accounts' : getAccountName(selectedAccount);
        let csv = `General Ledger Report - ${accountName}\n`;
        csv += `Period: ${period}\n`;
        csv += `Generated: ${format(new Date(), 'PPP')}\n\n`;
        
        csv += 'Date,Reference,Description,Account,Debit,Credit,Balance\n';
        
        ledgerData.forEach(entry => {
            csv += `${entry.transaction_date},${entry.reference_number},"${entry.transaction_description}",${getAccountName(entry.account_code)},${entry.debit_amount || 0},${entry.credit_amount || 0},${entry.running_balance}\n`;
        });
        
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `general-ledger-${selectedAccount === 'all' ? 'all' : selectedAccount}-${period}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();
    };

    return (
        <Card className="neu-card">
            <CardHeader>
                <div className="flex justify-between items-center">
                    <CardTitle className="text-xl font-bold text-neu-text-primary flex items-center gap-3">
                        <div className="w-8 h-8 neu-button rounded-2xl flex items-center justify-center">
                            <BookOpen className="w-4 h-4 text-neu-accent" />
                        </div>
                        General Ledger
                    </CardTitle>
                    <div className="flex items-center gap-4">
                        <Select value={selectedAccount} onValueChange={setSelectedAccount}>
                            <SelectTrigger className="w-64 neu-button border-none">
                                <SelectValue placeholder="Select account" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Accounts</SelectItem>
                                {accounts.map(account => (
                                    <SelectItem key={account.id} value={account.account_code}>
                                        {account.account_code} - {account.account_name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Button 
                            onClick={exportToCSV}
                            className="neu-button-interactive"
                            disabled={ledgerData.length === 0}
                        >
                            <Download className="w-4 h-4 mr-2" />
                            Export CSV
                        </Button>
                    </div>
                </div>
                {selectedAccount !== 'all' && (
                    <div className="text-sm text-neu-text-secondary">
                        Current Balance: <span className="font-semibold">KES {formatCurrency(accountBalance)}</span>
                    </div>
                )}
            </CardHeader>
            <CardContent>
                <div className="neu-inset rounded-2xl p-4">
                    {ledgerData.length > 0 ? (
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Date</TableHead>
                                        <TableHead>Reference</TableHead>
                                        <TableHead>Description</TableHead>
                                        {selectedAccount === 'all' && <TableHead>Account</TableHead>}
                                        <TableHead className="text-right">Debit</TableHead>
                                        <TableHead className="text-right">Credit</TableHead>
                                        <TableHead className="text-right">Balance</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {ledgerData.map((entry, index) => (
                                        <TableRow key={index}>
                                            <TableCell className="font-mono text-sm">
                                                {format(new Date(entry.transaction_date), 'MMM dd, yyyy')}
                                            </TableCell>
                                            <TableCell className="font-mono text-sm">
                                                {entry.reference_number}
                                            </TableCell>
                                            <TableCell className="max-w-xs truncate">
                                                {entry.transaction_description}
                                            </TableCell>
                                            {selectedAccount === 'all' && (
                                                <TableCell className="text-sm">
                                                    {entry.account_code} - {entry.account_name}
                                                </TableCell>
                                            )}
                                            <TableCell className="text-right font-mono">
                                                {entry.debit_amount > 0 && `KES ${formatCurrency(entry.debit_amount)}`}
                                            </TableCell>
                                            <TableCell className="text-right font-mono">
                                                {entry.credit_amount > 0 && `KES ${formatCurrency(entry.credit_amount)}`}
                                            </TableCell>
                                            <TableCell className="text-right font-mono font-semibold">
                                                KES {formatCurrency(entry.running_balance)}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    ) : (
                        <div className="text-center py-8 text-neu-text-secondary">
                            <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-50" />
                            <p>No ledger entries found for the selected criteria.</p>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}