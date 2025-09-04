import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from 'date-fns';
import { BookOpen } from 'lucide-react';
import FinancialReportingService from '../../services/FinancialReportingService';

export default function GeneralLedger({ transactions = [], accounts = [], period = 'this_year', isLoading, companyProfile }) {

    const { ledgerData, dateRange } = useMemo(() => {
        if (isLoading || !transactions.length || !accounts.length) {
            return { ledgerData: null, dateRange: null };
        }
        
        const range = FinancialReportingService.getDateRange(period);
        const data = FinancialReportingService.generateGeneralLedger(transactions, accounts, period);

        return { ledgerData: data, dateRange: range };

    }, [transactions, accounts, period, isLoading]);

    const formatCurrency = (amount) => {
        return amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    if (isLoading) {
        return (
            <Card>
                <CardContent className="p-6 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-600 mx-auto mb-4"></div>
                    <p>Loading General Ledger...</p>
                </CardContent>
            </Card>
        );
    }

    if (!ledgerData || !ledgerData.hasData) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <BookOpen className="w-5 h-5" />
                        General Ledger
                    </CardTitle>
                    <CardDescription>
                        {dateRange && `For the period from ${format(dateRange.startDate, 'MMM dd, yyyy')} to ${format(dateRange.endDate, 'MMM dd, yyyy')}`}
                    </CardDescription>
                </CardHeader>
                <CardContent className="p-6 text-center text-slate-500">
                    <p>No transactions found for the selected period.</p>
                </CardContent>
            </Card>
        );
    }

    const { accounts: ledgerAccounts } = ledgerData;

    return (
        <div className="space-y-6">
            <div className="text-center mb-6">
                <h2 className="text-2xl font-bold text-slate-800">{companyProfile?.company_name || 'Your Company'}</h2>
                <p className="text-lg text-slate-600">General Ledger</p>
                <p className="text-sm text-slate-500">For the period from {format(dateRange.startDate, 'MMM dd, yyyy')} to {format(dateRange.endDate, 'MMM dd, yyyy')}</p>
            </div>

            {ledgerAccounts.map(account => (
                <Card key={account.accountCode}>
                    <CardHeader>
                        <CardTitle>{account.accountCode} - {account.accountName}</CardTitle>
                        <CardDescription>
                            Account Type: <Badge variant="outline">{account.accountType}</Badge>
                            {account.normalBalance && <span className="ml-2">Normal Balance: {account.normalBalance}</span>}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Description</TableHead>
                                    <TableHead>Reference</TableHead>
                                    <TableHead className="text-right">Debit</TableHead>
                                    <TableHead className="text-right">Credit</TableHead>
                                    <TableHead className="text-right">Balance</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                <TableRow className="font-semibold bg-slate-50">
                                    <TableCell colSpan={5}>Opening Balance</TableCell>
                                    <TableCell className="text-right">KES {formatCurrency(account.openingBalance)}</TableCell>
                                </TableRow>
                                {account.entries.map((entry, index) => (
                                    <TableRow key={index}>
                                        <TableCell>{format(new Date(entry.date), 'dd-MMM-yyyy')}</TableCell>
                                        <TableCell>{entry.description}</TableCell>
                                        <TableCell className="font-mono text-sm">{entry.reference || '-'}</TableCell>
                                        <TableCell className="text-right font-mono">
                                            {entry.debit > 0 ? `KES ${formatCurrency(entry.debit)}` : '-'}
                                        </TableCell>
                                        <TableCell className="text-right font-mono">
                                            {entry.credit > 0 ? `KES ${formatCurrency(entry.credit)}` : '-'}
                                        </TableCell>
                                        <TableCell className="text-right font-mono">
                                            KES {formatCurrency(entry.balance)}
                                        </TableCell>
                                    </TableRow>
                                ))}
                                <TableRow className="font-semibold bg-slate-50 border-t">
                                    <TableCell colSpan={5}>Closing Balance</TableCell>
                                    <TableCell className="text-right">KES {formatCurrency(account.closingBalance)}</TableCell>
                                </TableRow>
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}