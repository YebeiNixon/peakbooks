import React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, CheckCircle } from 'lucide-react';
import { isBefore, isEqual } from 'date-fns';
import ChartOfAccountsService from '../../services/ChartOfAccountsService';

export default function TrialBalance({ accounts, transactions, asOfDate }) {
    if (!accounts || !transactions) return null;

    const calculateAsOfBalance = (account) => {
        const historicalTransactions = transactions.filter(t => 
            isBefore(new Date(t.transaction_date), asOfDate) || isEqual(new Date(t.transaction_date), asOfDate)
        );

        const balance = historicalTransactions
            .flatMap(t => t.journal_entries || [])
            .filter(entry => entry.account_code === account.account_code)
            .reduce((sum, entry) => {
                const debit = parseFloat(entry.debit_amount) || 0;
                const credit = parseFloat(entry.credit_amount) || 0;
                return sum + (debit - credit);
            }, 0);
            
        return balance;
    };

    let totalDebits = 0;
    let totalCredits = 0;

    const balances = accounts.map(acc => {
        const balance = calculateAsOfBalance(acc);
        const roundedBalance = Math.round(balance * 100) / 100; // Round to 2 decimal places
        
        if (roundedBalance > 0) totalDebits += roundedBalance;
        if (roundedBalance < 0) totalCredits += Math.abs(roundedBalance);
        
        return { ...acc, balance: roundedBalance };
    }).filter(acc => Math.abs(acc.balance) > 0.01); // Filter out zero balances

    // Round totals to avoid floating point precision issues
    totalDebits = Math.round(totalDebits * 100) / 100;
    totalCredits = Math.round(totalCredits * 100) / 100;
    
    // Validate trial balance
    const validation = ChartOfAccountsService.validateTrialBalance(accounts, transactions);
    const difference = Math.abs(totalDebits - totalCredits);
    const isBalanced = difference < 0.01;

    return (
        <div className="space-y-4">
            {/* Balance Status Alert */}
            <Alert variant={isBalanced ? "default" : "destructive"}>
                {isBalanced ? (
                    <CheckCircle className="h-4 w-4" />
                ) : (
                    <AlertTriangle className="h-4 w-4" />
                )}
                <AlertDescription>
                    {isBalanced 
                        ? "Trial Balance is in balance - all debits equal credits."
                        : `Trial Balance is OUT OF BALANCE by KES ${difference.toLocaleString(undefined, { minimumFractionDigits: 2 })}. Please review your journal entries.`
                    }
                </AlertDescription>
            </Alert>

            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Account Code</TableHead>
                        <TableHead>Account Name</TableHead>
                        <TableHead className="text-right">Debit (KES)</TableHead>
                        <TableHead className="text-right">Credit (KES)</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {balances.map(acc => (
                        <TableRow key={acc.id}>
                            <TableCell className="font-mono">{acc.account_code}</TableCell>
                            <TableCell>{acc.account_name}</TableCell>
                            <TableCell className="text-right font-mono">
                                {acc.balance > 0 ? acc.balance.toLocaleString(undefined, { minimumFractionDigits: 2 }) : '-'}
                            </TableCell>
                            <TableCell className="text-right font-mono">
                                {acc.balance < 0 ? Math.abs(acc.balance).toLocaleString(undefined, { minimumFractionDigits: 2 }) : '-'}
                            </TableCell>
                        </TableRow>
                    ))}
                    
                    <TableRow className={`font-bold text-lg border-t-2 ${isBalanced ? 'bg-green-50' : 'bg-red-50'}`}>
                        <TableCell colSpan={2} className="text-right">TOTALS</TableCell>
                        <TableCell className="text-right font-mono">
                            {totalDebits.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </TableCell>
                        <TableCell className="text-right font-mono">
                            {totalCredits.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </TableCell>
                    </TableRow>
                    
                    {!isBalanced && (
                        <TableRow className="font-semibold text-red-600 bg-red-50">
                            <TableCell colSpan={2} className="text-right">DIFFERENCE</TableCell>
                            <TableCell className="text-right font-mono">
                                {difference.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </TableCell>
                            <TableCell className="text-right">-</TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </div>
    );
}