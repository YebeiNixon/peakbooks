import React, { useMemo } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from 'date-fns';

export default function GeneralLedger({ transactions, accounts, period, isLoading }) {
    
    const formatCurrency = (amount) => {
        return (amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 });
    };

    const ledgerData = useMemo(() => {
        if (isLoading || !transactions || !accounts) return [];
        
        let allEntries = [];
        transactions.forEach(txn => {
            (txn.journal_entries || []).forEach(entry => {
                allEntries.push({
                    date: txn.transaction_date,
                    account_code: entry.account_code,
                    description: txn.description,
                    debit: entry.debit_amount || 0,
                    credit: entry.credit_amount || 0
                });
            });
        });

        // Group by account
        const groupedByAccount = allEntries.reduce((acc, entry) => {
            const code = entry.account_code;
            if (!acc[code]) {
                acc[code] = {
                    entries: [],
                    running_balance: 0,
                    debit_total: 0,
                    credit_total: 0
                };
            }
            acc[code].entries.push(entry);
            return acc;
        }, {});

        // Sort entries by date and calculate running balance
        Object.keys(groupedByAccount).forEach(code => {
            const account = accounts.find(a => a.account_code === code);
            const normalBalance = account?.normal_balance || 'debit';
            
            groupedByAccount[code].entries.sort((a, b) => new Date(a.date) - new Date(b.date));
            
            let runningBalance = 0;
            let debitTotal = 0;
            let creditTotal = 0;

            groupedByAccount[code].entries = groupedByAccount[code].entries.map(entry => {
                const change = entry.debit - entry.credit;
                
                if (normalBalance === 'debit') {
                    runningBalance += change;
                } else {
                    runningBalance -= change;
                }
                
                debitTotal += entry.debit;
                creditTotal += entry.credit;
                
                return { ...entry, running_balance: runningBalance };
            });

            groupedByAccount[code].debit_total = debitTotal;
            groupedByAccount[code].credit_total = creditTotal;
            groupedByAccount[code].ending_balance = runningBalance;
        });

        return groupedByAccount;
    }, [transactions, accounts, isLoading]);

    if (isLoading) return <p>Loading General Ledger...</p>;
    if (Object.keys(ledgerData).length === 0) return <p>No ledger data available for this period.</p>;

    return (
        <div className="space-y-8">
            {accounts.filter(acc => ledgerData[acc.account_code]).map(account => (
                <div key={account.id} className="neu-inset p-4 rounded-lg">
                    <h3 className="text-lg font-bold mb-2">
                        {account.account_code} - {account.account_name}
                    </h3>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Description</TableHead>
                                <TableHead className="text-right">Debit</TableHead>
                                <TableHead className="text-right">Credit</TableHead>
                                <TableHead className="text-right">Balance</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {ledgerData[account.account_code].entries.map((entry, index) => (
                                <TableRow key={index}>
                                    <TableCell>{format(new Date(entry.date), 'MMM dd, yyyy')}</TableCell>
                                    <TableCell>{entry.description}</TableCell>
                                    <TableCell className="text-right">
                                        {entry.debit > 0 ? formatCurrency(entry.debit) : ''}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {entry.credit > 0 ? formatCurrency(entry.credit) : ''}
                                    </TableCell>
                                    <TableCell className="text-right">{formatCurrency(entry.running_balance)}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                        <tfoot>
                            <TableRow className="font-bold bg-gray-50/50">
                                <TableCell colSpan={2}>Total</TableCell>
                                <TableCell className="text-right">
                                    {formatCurrency(ledgerData[account.account_code].debit_total)}
                                </TableCell>
                                <TableCell className="text-right">
                                    {formatCurrency(ledgerData[account.account_code].credit_total)}
                                </TableCell>
                                <TableCell className="text-right">
                                    {formatCurrency(ledgerData[account.account_code].ending_balance)}
                                </TableCell>
                            </TableRow>
                        </tfoot>
                    </Table>
                </div>
            ))}
        </div>
    );
}