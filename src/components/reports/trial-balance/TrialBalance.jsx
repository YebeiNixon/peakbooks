
import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, AlertTriangle, Scale, Info } from 'lucide-react';
import { Alert, AlertDescription } from "@/components/ui/alert";
import { format } from 'date-fns';

const getDateRange = (period) => {
    const now = new Date();
    switch (period) {
        case 'this_month':
            return { startDate: new Date(now.getFullYear(), now.getMonth(), 1), endDate: now };
        case 'last_month':
            const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            return { 
                startDate: lastMonth, 
                endDate: new Date(now.getFullYear(), now.getMonth(), 0) 
            };
        case 'this_year':
            return { startDate: new Date(now.getFullYear(), 0, 1), endDate: now };
        case 'last_year':
            return { 
                startDate: new Date(now.getFullYear() - 1, 0, 1), 
                endDate: new Date(now.getFullYear() - 1, 11, 31) 
            };
        default:
            return { startDate: new Date(2020, 0, 1), endDate: now };
    }
};

export default function TrialBalance({ transactions = [], accounts = [], period = 'this_year', isLoading, companyProfile }) {

    const { trialBalanceData, dateRange, debugInfo } = useMemo(() => {
        // CRITICAL FIX: Guard against undefined arrays
        if (isLoading || !(transactions || []).length || !(accounts || []).length) {
            return { trialBalanceData: null, dateRange: null, debugInfo: null };
        }
        
        console.log('=== TRIAL BALANCE DETAILED DEBUG ===');
        const range = getDateRange(period);
        
        // CRITICAL FIX: Guard against undefined array before filtering
        const periodTransactions = (transactions || []).filter(t => {
            const txDate = new Date(t.transaction_date);
            const isInPeriod = txDate >= range.startDate && txDate <= range.endDate;
            return isInPeriod;
        });
        
        // Initialize account balances
        const accountBalances = new Map();
        accounts.forEach(acc => {
            accountBalances.set(acc.account_code, {
                account_code: acc.account_code,
                account_name: acc.account_name,
                account_type: acc.account_type,
                normal_balance: acc.normal_balance,
                debit_sum: 0,
                credit_sum: 0,
            });
        });
        
        // Track debugging info and INVALID ACCOUNTS
        let totalEntriesProcessed = 0;
        let totalDebitAmount = 0;
        let totalCreditAmount = 0;
        let transactionsWithoutEntries = 0;
        let entriesWithoutAccount = 0;
        const invalidAccountCodes = new Set(); // Track which account codes are invalid
        const invalidEntries = []; // Store details of invalid entries
        
        // Process journal entries
        for (const transaction of periodTransactions) {
            if (!transaction.journal_entries || !Array.isArray(transaction.journal_entries)) {
                transactionsWithoutEntries++;
                console.warn('Transaction missing journal entries:', transaction.reference_number, transaction);
                continue;
            }
            
            for (const entry of transaction.journal_entries) {
                totalEntriesProcessed++;
                
                const account = accountBalances.get(entry.account_code);
                if (!account) {
                    entriesWithoutAccount++;
                    invalidAccountCodes.add(entry.account_code);
                    invalidEntries.push({
                        transaction_ref: transaction.reference_number,
                        account_code: entry.account_code,
                        account_name: entry.account_name,
                        debit_amount: parseFloat(entry.debit_amount) || 0,
                        credit_amount: parseFloat(entry.credit_amount) || 0
                    });
                    console.warn('INVALID ACCOUNT:', entry.account_code, 'in transaction', transaction.reference_number);
                    continue;
                }
                
                // Parse amounts
                const debitAmount = parseFloat(entry.debit_amount) || 0;
                const creditAmount = parseFloat(entry.credit_amount) || 0;
                
                // Validate that each entry has either debit OR credit, not both
                if (debitAmount > 0 && creditAmount > 0) {
                    console.warn('Entry has both debit and credit amounts:', entry);
                }
                
                if (debitAmount === 0 && creditAmount === 0) {
                    console.warn('Entry has no debit or credit amount:', entry);
                    continue;
                }
                
                // Add to account totals
                account.debit_sum += debitAmount;
                account.credit_sum += creditAmount;
                
                // Add to global totals for validation
                totalDebitAmount += debitAmount;
                totalCreditAmount += creditAmount;
            }
        }
        
        // Get accounts with activity and calculate their final balances
        const accountsWithActivity = [];
        
        for (const [accountCode, account] of accountBalances) {
            if (account.debit_sum > 0 || account.credit_sum > 0) {
                // For trial balance, we show the raw debit and credit totals
                // The "balance" shown is based on normal balance rules
                let displayBalance = 0;
                
                if (account.normal_balance === 'debit') {
                    displayBalance = account.debit_sum - account.credit_sum;
                } else {
                    displayBalance = account.credit_sum - account.debit_sum;
                }
                
                accountsWithActivity.push({
                    ...account,
                    final_balance: displayBalance
                });
            }
        }
        
        // Verify trial balance equation: Total Debits = Total Credits
        const isBalanced = Math.abs(totalDebitAmount - totalCreditAmount) < 0.01;
        const variance = totalDebitAmount - totalCreditAmount;
        
        const debugInfo = {
            totalEntriesProcessed,
            totalDebitAmount,
            totalCreditAmount,
            transactionsWithoutEntries,
            entriesWithoutAccount,
            invalidAccountCodes: Array.from(invalidAccountCodes),
            invalidEntries: invalidEntries.slice(0, 10), // Show first 10 invalid entries
            accountsWithActivity: accountsWithActivity.length
        };
        
        const data = {
            rows: accountsWithActivity.sort((a, b) => a.account_code.localeCompare(b.account_code)),
            totalDebits: totalDebitAmount,
            totalCredits: totalCreditAmount,
            isBalanced,
            variance,
            hasData: accountsWithActivity.length > 0
        };
        
        return { trialBalanceData: data, dateRange: range, debugInfo };

    }, [transactions, accounts, period, isLoading, companyProfile]);

    const getAccountTypeColor = (type) => {
        switch (type) {
            case 'asset': return 'bg-green-100 text-green-800';
            case 'liability': return 'bg-red-100 text-red-800';
            case 'equity': return 'bg-blue-100 text-blue-800';
            case 'revenue': return 'bg-purple-100 text-purple-800';
            case 'expense': return 'bg-orange-100 text-orange-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    const formatCurrency = (amount) => {
        return amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    if (isLoading) {
        return (
            <Card>
                <CardContent className="p-6 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-600 mx-auto mb-4"></div>
                    <p>Preparing Trial Balance...</p>
                </CardContent>
            </Card>
        );
    }

    if (!trialBalanceData || !trialBalanceData.hasData) {
        return (
            <Card>
                <CardHeader className="text-center">
                    <CardTitle className="text-xl font-bold text-slate-800">{companyProfile?.company_name || 'Your Company'}</CardTitle>
                    <p className="text-lg text-slate-600">Trial Balance</p>
                    {dateRange && <p className="text-sm text-slate-500">As at {format(dateRange.endDate, 'MMMM dd, yyyy')}</p>}
                </CardHeader>
                <CardContent className="p-6 text-center text-slate-500">
                    <p className="font-semibold mb-2">No Trial Balance Data</p>
                    <p>No transactions found for the selected period.</p>
                </CardContent>
            </Card>
        );
    }

    const { rows, totalDebits, totalCredits, isBalanced, variance } = trialBalanceData;

    return (
        <div className="space-y-6">
            {/* Debug Information */}
            {debugInfo && (
                <Alert className="border-blue-200 bg-blue-50">
                    <Info className="w-4 h-4 text-blue-600" />
                    <AlertDescription className="text-blue-800">
                        <strong>Debug Info:</strong> Processed {debugInfo.totalEntriesProcessed} journal entries. 
                        Total Debits: KES {formatCurrency(debugInfo.totalDebitAmount)}, 
                        Total Credits: KES {formatCurrency(debugInfo.totalCreditAmount)}.
                        {debugInfo.entriesWithoutAccount > 0 && ` Warning: ${debugInfo.entriesWithoutAccount} entries had invalid account codes.`}
                    </AlertDescription>
                </Alert>
            )}

            {/* Invalid Account Codes Alert */}
            {debugInfo && debugInfo.invalidAccountCodes.length > 0 && (
                <Alert className="border-red-200 bg-red-50">
                    <AlertTriangle className="w-4 h-4 text-red-600" />
                    <AlertDescription className="text-red-800">
                        <strong>Data Integrity Issue:</strong> Found {debugInfo.entriesWithoutAccount} journal entries using invalid account codes.
                        <br />
                        <strong>Missing Account Codes:</strong> {debugInfo.invalidAccountCodes.join(', ')}
                        <br />
                        <strong>Sample Invalid Entries:</strong>
                        {debugInfo.invalidEntries.map((entry, i) => (
                            <div key={i} className="text-xs mt-1">
                                • Transaction {entry.transaction_ref}: Account {entry.account_code} "{entry.account_name}" (Debit: {formatCurrency(entry.debit_amount)}, Credit: {formatCurrency(entry.credit_amount)})
                            </div>
                        ))}
                        <div className="mt-2 text-sm">
                            <strong>Solution:</strong> Either create these missing accounts in your Chart of Accounts, or update the transactions to use correct account codes.
                        </div>
                    </AlertDescription>
                </Alert>
            )}

            {/* Balance Status Alert */}
            <Alert className={isBalanced ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}>
                <div className="flex items-center gap-2">
                    {isBalanced ? <CheckCircle className="w-4 h-4 text-green-600" /> : <AlertTriangle className="w-4 h-4 text-red-600" />}
                    <AlertDescription className={isBalanced ? "text-green-800" : "text-red-800"}>
                        {isBalanced 
                            ? `Trial Balance is in balance: Total Debits (KES ${formatCurrency(totalDebits)}) = Total Credits (KES ${formatCurrency(totalCredits)})`
                            : `Trial Balance is out of balance by KES ${formatCurrency(Math.abs(variance))}. This is caused by ${debugInfo?.entriesWithoutAccount || 0} journal entries with invalid account codes being excluded from the calculation.`
                        }
                    </AlertDescription>
                </div>
            </Alert>

            <Card>
                <CardHeader className="text-center">
                    <CardTitle className="flex items-center justify-center gap-2">
                        <Scale className="w-6 h-6" />
                        {companyProfile?.company_name || 'Your Company'}
                    </CardTitle>
                    <p className="text-lg font-semibold text-slate-600">Trial Balance</p>
                    <p className="text-sm text-slate-500">As at {format(dateRange.endDate, 'MMMM dd, yyyy')}</p>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-24">Account Code</TableHead>
                                    <TableHead>Account Name</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead className="text-right">Total Debits</TableHead>
                                    <TableHead className="text-right">Total Credits</TableHead>
                                    <TableHead className="text-right">Balance</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {rows.map(row => (
                                    <TableRow key={row.account_code}>
                                        <TableCell className="font-mono text-sm">{row.account_code}</TableCell>
                                        <TableCell className="font-medium">{row.account_name}</TableCell>
                                        <TableCell>
                                            <Badge className={getAccountTypeColor(row.account_type)}>
                                                {row.account_type}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right font-mono">
                                            KES {formatCurrency(row.debit_sum)}
                                        </TableCell>
                                        <TableCell className="text-right font-mono">
                                            KES {formatCurrency(row.credit_sum)}
                                        </TableCell>
                                        <TableCell className="text-right font-mono font-bold">
                                            KES {formatCurrency(row.final_balance)}
                                        </TableCell>
                                    </TableRow>
                                ))}
                                
                                {/* Totals Row */}
                                <TableRow className="font-bold text-lg bg-slate-100 border-t-2">
                                    <TableCell colSpan={3} className="text-right">TOTALS:</TableCell>
                                    <TableCell className="text-right font-mono">
                                        KES {formatCurrency(totalDebits)}
                                    </TableCell>
                                    <TableCell className="text-right font-mono">
                                        KES {formatCurrency(totalCredits)}
                                    </TableCell>
                                    <TableCell className="text-right font-mono">
                                        {isBalanced ? 
                                            <span className="text-green-600">BALANCED</span> : 
                                            <span className="text-red-600">OUT OF BALANCE</span>
                                        }
                                    </TableCell>
                                </TableRow>
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
