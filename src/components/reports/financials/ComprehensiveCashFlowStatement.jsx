import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency } from "@/components/utils/formatters";

/**
 * IFRS-Compliant Statement of Cash Flows
 * Shows cash flows from operating, investing, and financing activities
 */
export default function ComprehensiveCashFlowStatement({ 
    transactions = [], 
    invoices = [], 
    expenses = [], 
    period = 'this_year',
    companyProfile 
}) {
    const cashFlowData = useMemo(() => {
        const now = new Date();
        let startDate, endDate;

        // Define period dates
        switch (period) {
            case 'this_month':
                startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                break;
            case 'this_quarter':
                const quarter = Math.floor(now.getMonth() / 3);
                startDate = new Date(now.getFullYear(), quarter * 3, 1);
                endDate = new Date(now.getFullYear(), quarter * 3 + 3, 0);
                break;
            case 'this_year':
                startDate = new Date(now.getFullYear(), 0, 1);
                endDate = new Date(now.getFullYear(), 11, 31);
                break;
            default:
                startDate = new Date(now.getFullYear(), 0, 1);
                endDate = new Date(now.getFullYear(), 11, 31);
        }

        // Filter transactions by period
        const periodTransactions = transactions.filter(t => {
            const transDate = new Date(t.transaction_date);
            return transDate >= startDate && transDate <= endDate;
        });

        const periodInvoices = invoices.filter(i => {
            const invDate = new Date(i.invoice_date);
            return invDate >= startDate && invDate <= endDate;
        });

        const periodExpenses = expenses.filter(e => {
            const expDate = new Date(e.expense_date);
            return expDate >= startDate && expDate <= endDate;
        });

        // Calculate Operating Activities
        const operatingActivities = {
            // Cash receipts from customers
            cashFromCustomers: periodInvoices
                .filter(i => i.status === 'paid')
                .reduce((sum, i) => sum + (i.total_amount || 0), 0),
            
            // Cash paid to suppliers and employees
            cashToSuppliers: periodExpenses
                .filter(e => e.status === 'paid')
                .reduce((sum, e) => sum + (e.amount || 0), 0),
            
            // Interest paid
            interestPaid: periodExpenses
                .filter(e => e.category === 'interest' || e.description?.toLowerCase().includes('interest'))
                .reduce((sum, e) => sum + (e.amount || 0), 0),
            
            // Taxes paid
            taxesPaid: periodExpenses
                .filter(e => e.category === 'taxes' || e.description?.toLowerCase().includes('tax'))
                .reduce((sum, e) => sum + (e.amount || 0), 0),
        };

        const netOperatingCashFlow = operatingActivities.cashFromCustomers - 
            operatingActivities.cashToSuppliers - 
            operatingActivities.interestPaid - 
            operatingActivities.taxesPaid;

        // Calculate Investing Activities
        const investingActivities = {
            // Purchase of property, plant, and equipment
            assetPurchases: periodExpenses
                .filter(e => e.category === 'equipment' || e.category === 'assets')
                .reduce((sum, e) => sum + (e.amount || 0), 0),
            
            // Proceeds from sale of equipment
            assetSales: 0, // TODO: Implement asset sales tracking
        };

        const netInvestingCashFlow = investingActivities.assetSales - investingActivities.assetPurchases;

        // Calculate Financing Activities
        const financingActivities = {
            // Proceeds from borrowings
            borrowings: periodTransactions
                .filter(t => t.description?.toLowerCase().includes('loan') && t.transaction_type === 'debit')
                .reduce((sum, t) => sum + (t.amount || 0), 0),
            
            // Repayment of borrowings
            loanRepayments: periodTransactions
                .filter(t => t.description?.toLowerCase().includes('loan') && t.transaction_type === 'credit')
                .reduce((sum, t) => sum + (t.amount || 0), 0),
            
            // Owner contributions
            ownerContributions: periodTransactions
                .filter(t => t.description?.toLowerCase().includes('capital') && t.transaction_type === 'debit')
                .reduce((sum, t) => sum + (t.amount || 0), 0),
            
            // Dividends paid
            dividendsPaid: periodTransactions
                .filter(t => t.description?.toLowerCase().includes('dividend'))
                .reduce((sum, t) => sum + (t.amount || 0), 0),
        };

        const netFinancingCashFlow = financingActivities.borrowings + 
            financingActivities.ownerContributions - 
            financingActivities.loanRepayments - 
            financingActivities.dividendsPaid;

        // Calculate net change in cash
        const netChangeInCash = netOperatingCashFlow + netInvestingCashFlow + netFinancingCashFlow;

        // Calculate cash at beginning of period (simplified)
        const cashAtBeginning = transactions
            .filter(t => new Date(t.transaction_date) < startDate)
            .filter(t => t.account_id === '1000' || t.account_id === '1010') // Cash and Bank accounts
            .reduce((sum, t) => {
                return t.transaction_type === 'debit' ? sum + t.amount : sum - t.amount;
            }, 0);

        const cashAtEnd = cashAtBeginning + netChangeInCash;

        return {
            operatingActivities,
            netOperatingCashFlow,
            investingActivities,
            netInvestingCashFlow,
            financingActivities,
            netFinancingCashFlow,
            netChangeInCash,
            cashAtBeginning,
            cashAtEnd,
            startDate,
            endDate
        };
    }, [transactions, invoices, expenses, period]);

    const currency = companyProfile?.base_currency || 'KES';

    return (
        <div className="space-y-6">
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle className="text-2xl text-neu-text-primary">
                        Statement of Cash Flows (IFRS Compliant)
                    </CardTitle>
                    <p className="text-neu-text-secondary">
                        For the period from {cashFlowData.startDate.toLocaleDateString()} to {cashFlowData.endDate.toLocaleDateString()}
                    </p>
                </CardHeader>
                <CardContent>
                    <div className="space-y-6">
                        {/* Operating Activities */}
                        <div>
                            <h3 className="text-lg font-semibold mb-4 text-neu-text-primary">Cash flows from operating activities</h3>
                            <Table>
                                <TableBody>
                                    <TableRow>
                                        <TableCell className="font-medium">Cash receipts from customers</TableCell>
                                        <TableCell className="text-right">
                                            {formatCurrency(cashFlowData.operatingActivities.cashFromCustomers, currency)}
                                        </TableCell>
                                    </TableRow>
                                    <TableRow>
                                        <TableCell className="font-medium">Cash paid to suppliers and employees</TableCell>
                                        <TableCell className="text-right">
                                            ({formatCurrency(cashFlowData.operatingActivities.cashToSuppliers, currency)})
                                        </TableCell>
                                    </TableRow>
                                    <TableRow>
                                        <TableCell className="font-medium">Interest paid</TableCell>
                                        <TableCell className="text-right">
                                            ({formatCurrency(cashFlowData.operatingActivities.interestPaid, currency)})
                                        </TableCell>
                                    </TableRow>
                                    <TableRow>
                                        <TableCell className="font-medium">Taxes paid</TableCell>
                                        <TableCell className="text-right">
                                            ({formatCurrency(cashFlowData.operatingActivities.taxesPaid, currency)})
                                        </TableCell>
                                    </TableRow>
                                    <TableRow className="border-t-2 font-bold">
                                        <TableCell>Net cash from operating activities</TableCell>
                                        <TableCell className="text-right">
                                            {formatCurrency(cashFlowData.netOperatingCashFlow, currency)}
                                        </TableCell>
                                    </TableRow>
                                </TableBody>
                            </Table>
                        </div>

                        {/* Investing Activities */}
                        <div>
                            <h3 className="text-lg font-semibold mb-4 text-neu-text-primary">Cash flows from investing activities</h3>
                            <Table>
                                <TableBody>
                                    <TableRow>
                                        <TableCell className="font-medium">Purchase of property, plant and equipment</TableCell>
                                        <TableCell className="text-right">
                                            ({formatCurrency(cashFlowData.investingActivities.assetPurchases, currency)})
                                        </TableCell>
                                    </TableRow>
                                    <TableRow>
                                        <TableCell className="font-medium">Proceeds from sale of equipment</TableCell>
                                        <TableCell className="text-right">
                                            {formatCurrency(cashFlowData.investingActivities.assetSales, currency)}
                                        </TableCell>
                                    </TableRow>
                                    <TableRow className="border-t-2 font-bold">
                                        <TableCell>Net cash used in investing activities</TableCell>
                                        <TableCell className="text-right">
                                            {formatCurrency(cashFlowData.netInvestingCashFlow, currency)}
                                        </TableCell>
                                    </TableRow>
                                </TableBody>
                            </Table>
                        </div>

                        {/* Financing Activities */}
                        <div>
                            <h3 className="text-lg font-semibold mb-4 text-neu-text-primary">Cash flows from financing activities</h3>
                            <Table>
                                <TableBody>
                                    <TableRow>
                                        <TableCell className="font-medium">Proceeds from borrowings</TableCell>
                                        <TableCell className="text-right">
                                            {formatCurrency(cashFlowData.financingActivities.borrowings, currency)}
                                        </TableCell>
                                    </TableRow>
                                    <TableRow>
                                        <TableCell className="font-medium">Repayment of borrowings</TableCell>
                                        <TableCell className="text-right">
                                            ({formatCurrency(cashFlowData.financingActivities.loanRepayments, currency)})
                                        </TableCell>
                                    </TableRow>
                                    <TableRow>
                                        <TableCell className="font-medium">Owner contributions</TableCell>
                                        <TableCell className="text-right">
                                            {formatCurrency(cashFlowData.financingActivities.ownerContributions, currency)}
                                        </TableCell>
                                    </TableRow>
                                    <TableRow>
                                        <TableCell className="font-medium">Dividends paid</TableCell>
                                        <TableCell className="text-right">
                                            ({formatCurrency(cashFlowData.financingActivities.dividendsPaid, currency)})
                                        </TableCell>
                                    </TableRow>
                                    <TableRow className="border-t-2 font-bold">
                                        <TableCell>Net cash from financing activities</TableCell>
                                        <TableCell className="text-right">
                                            {formatCurrency(cashFlowData.netFinancingCashFlow, currency)}
                                        </TableCell>
                                    </TableRow>
                                </TableBody>
                            </Table>
                        </div>

                        {/* Net Change in Cash */}
                        <div className="border-t-4 pt-4">
                            <Table>
                                <TableBody>
                                    <TableRow className="font-bold text-lg">
                                        <TableCell>Net increase/(decrease) in cash and cash equivalents</TableCell>
                                        <TableCell className="text-right">
                                            {formatCurrency(cashFlowData.netChangeInCash, currency)}
                                        </TableCell>
                                    </TableRow>
                                    <TableRow>
                                        <TableCell>Cash and cash equivalents at beginning of period</TableCell>
                                        <TableCell className="text-right">
                                            {formatCurrency(cashFlowData.cashAtBeginning, currency)}
                                        </TableCell>
                                    </TableRow>
                                    <TableRow className="border-t-2 font-bold text-lg">
                                        <TableCell>Cash and cash equivalents at end of period</TableCell>
                                        <TableCell className="text-right">
                                            {formatCurrency(cashFlowData.cashAtEnd, currency)}
                                        </TableCell>
                                    </TableRow>
                                </TableBody>
                            </Table>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}