
import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Account } from '@/api/entities';
import { Transaction } from '@/api/entities';
import { OpeningBalance } from '@/api/entities';
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Download, RefreshCw } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

export default function FixedTrialBalance({ period }) {
    const [trialBalanceData, setTrialBalanceData] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [totalDebits, setTotalDebits] = useState(0);
    const [totalCredits, setTotalCredits] = useState(0);
    const [isBalanced, setIsBalanced] = useState(false);
    const [errors, setErrors] = useState([]);
    const { toast } = useToast();

    const calculateTrialBalance = useCallback(async () => {
        setIsLoading(true);
        setErrors([]);
        
        try {
            // Get all accounts
            const accounts = await Account.list();
            
            // Get all transactions for the period
            const transactions = await Transaction.filter({
                transaction_date: { $gte: period.start_date, $lte: period.end_date }
            });

            // Get opening balances
            const openingBalances = await OpeningBalance.filter({
                balance_date: { $lte: period.start_date }
            });

            const trialBalanceMap = new Map();
            
            // Initialize with chart of accounts
            accounts.forEach(account => {
                trialBalanceMap.set(account.account_code, {
                    account_code: account.account_code,
                    account_name: account.account_name,
                    account_type: account.account_type,
                    opening_balance: 0,
                    period_debits: 0,
                    period_credits: 0,
                    closing_debit: 0,
                    closing_credit: 0
                });
            });

            // Add opening balances
            openingBalances.forEach(opening => {
                const account = trialBalanceMap.get(opening.account_code);
                if (account) {
                    account.opening_balance = opening.opening_balance;
                }
            });

            // Process all transactions
            transactions.forEach(transaction => {
                if (!transaction.journal_entries) return;

                transaction.journal_entries.forEach(entry => {
                    const account = trialBalanceMap.get(entry.account_code);
                    if (account) {
                        account.period_debits += entry.debit_amount || 0;
                        account.period_credits += entry.credit_amount || 0;
                    } else {
                        setErrors(prev => [...prev, `Unknown account code: ${entry.account_code} in transaction ${transaction.reference_number}`]);
                    }
                });
            });

            // Calculate closing balances
            let totalDebits = 0;
            let totalCredits = 0;

            trialBalanceMap.forEach(account => {
                // Calculate net balance
                const netBalance = account.opening_balance + account.period_debits - account.period_credits;
                
                // Determine if balance goes to debit or credit column based on account type and balance
                if (['asset', 'expense'].includes(account.account_type)) {
                    // Normal debit balance accounts
                    if (netBalance >= 0) {
                        account.closing_debit = netBalance;
                        account.closing_credit = 0;
                    } else {
                        account.closing_debit = 0;
                        account.closing_credit = Math.abs(netBalance);
                    }
                } else {
                    // Normal credit balance accounts (liability, equity, revenue)
                    if (netBalance <= 0) {
                        account.closing_credit = Math.abs(netBalance);
                        account.closing_debit = 0;
                    } else {
                        account.closing_credit = 0;
                        account.closing_debit = netBalance;
                    }
                }
                
                totalDebits += account.closing_debit;
                totalCredits += account.closing_credit;
            });

            // Convert map to array and sort by account code
            const trialBalanceArray = Array.from(trialBalanceMap.values())
                .filter(account => account.closing_debit !== 0 || account.closing_credit !== 0 || account.opening_balance !== 0)
                .sort((a, b) => a.account_code.localeCompare(b.account_code));

            setTrialBalanceData(trialBalanceArray);
            setTotalDebits(totalDebits);
            setTotalCredits(totalCredits);
            setIsBalanced(Math.abs(totalDebits - totalCredits) < 0.01); // Allow for rounding differences

            if (!isBalanced && Math.abs(totalDebits - totalCredits) >= 0.01) {
                setErrors(prev => [...prev, `Trial Balance does not balance. Difference: ${Math.abs(totalDebits - totalCredits).toFixed(2)}`]);
            }

        } catch (error) {
            console.error('Error calculating trial balance:', error);
            toast({
                title: "Error",
                description: "Failed to calculate trial balance. Please check your data.",
                variant: "destructive"
            });
        } finally {
            setIsLoading(false);
        }
    }, [period, toast]); // period and toast are dependencies

    useEffect(() => {
        calculateTrialBalance();
    }, [calculateTrialBalance]); // calculateTrialBalance is a dependency here

    const exportToPDF = async () => {
        // TODO: Implement PDF export
        toast({ title: "Export", description: "PDF export functionality coming soon." });
    };

    if (isLoading) {
        return (
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle>Trial Balance</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center justify-center h-64">
                        <RefreshCw className="w-6 h-6 animate-spin text-neu-accent" />
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="neu-card">
            <CardHeader>
                <div className="flex justify-between items-center">
                    <div>
                        <CardTitle className="flex items-center gap-2">
                            Trial Balance
                            {isBalanced ? (
                                <Badge className="bg-green-100 text-green-800">Balanced</Badge>
                            ) : (
                                <Badge className="bg-red-100 text-red-800">Out of Balance</Badge>
                            )}
                        </CardTitle>
                        <p className="text-sm text-neu-text-secondary mt-1">
                            Period: {period.start_date} to {period.end_date}
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={calculateTrialBalance} size="sm">
                            <RefreshCw className="w-4 h-4 mr-2" />
                            Refresh
                        </Button>
                        <Button onClick={exportToPDF} size="sm">
                            <Download className="w-4 h-4 mr-2" />
                            Export PDF
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                {errors.length > 0 && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                            <AlertTriangle className="w-4 h-4 text-red-600" />
                            <span className="font-medium text-red-800">Errors Found:</span>
                        </div>
                        <ul className="text-sm text-red-700 space-y-1">
                            {errors.map((error, index) => (
                                <li key={index}>• {error}</li>
                            ))}
                        </ul>
                    </div>
                )}

                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Account Code</TableHead>
                                <TableHead>Account Name</TableHead>
                                <TableHead>Account Type</TableHead>
                                <TableHead className="text-right">Opening Balance</TableHead>
                                <TableHead className="text-right">Period Debits</TableHead>
                                <TableHead className="text-right">Period Credits</TableHead>
                                <TableHead className="text-right">Debit Balance</TableHead>
                                <TableHead className="text-right">Credit Balance</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {trialBalanceData.map((account) => (
                                <TableRow key={account.account_code}>
                                    <TableCell className="font-medium">{account.account_code}</TableCell>
                                    <TableCell>{account.account_name}</TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className="capitalize">
                                            {account.account_type}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {account.opening_balance.toLocaleString()}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {account.period_debits > 0 ? account.period_debits.toLocaleString() : '-'}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {account.period_credits > 0 ? account.period_credits.toLocaleString() : '-'}
                                    </TableCell>
                                    <TableCell className="text-right font-medium">
                                        {account.closing_debit > 0 ? account.closing_debit.toLocaleString() : '-'}
                                    </TableCell>
                                    <TableCell className="text-right font-medium">
                                        {account.closing_credit > 0 ? account.closing_credit.toLocaleString() : '-'}
                                    </TableCell>
                                </TableRow>
                            ))}
                            <TableRow className="border-t-2 border-neu-accent font-bold">
                                <TableCell colSpan={6} className="text-right">TOTALS:</TableCell>
                                <TableCell className="text-right">{totalDebits.toLocaleString()}</TableCell>
                                <TableCell className="text-right">{totalCredits.toLocaleString()}</TableCell>
                            </TableRow>
                            {!isBalanced && (
                                <TableRow className="bg-red-50">
                                    <TableCell colSpan={6} className="text-right text-red-700 font-medium">DIFFERENCE:</TableCell>
                                    <TableCell className="text-right text-red-700 font-bold">
                                        {Math.abs(totalDebits - totalCredits).toLocaleString()}
                                    </TableCell>
                                    <TableCell></TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    );
}
