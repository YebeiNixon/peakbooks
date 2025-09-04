import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertCircle, Eye, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import FinancialReportingService from '../../services/FinancialReportingService';

export default function CashFlowStatement({ transactions = [], accounts = [], period = 'this_year', isLoading, companyProfile }) {
    const [drillDownData, setDrillDownData] = useState(null);
    const [showDrillDown, setShowDrillDown] = useState(false);
    
    const { reportData, dateRange } = useMemo(() => {
        // CRITICAL FIX: Ensure transactions/accounts are arrays before proceeding.
        if (isLoading || !Array.isArray(transactions) || !Array.isArray(accounts)) {
            return { reportData: null, dateRange: null };
        }
        
        const range = FinancialReportingService.getDateRange(period);
        const data = FinancialReportingService.generateCashFlowStatement(transactions, accounts, period);

        return { reportData: data, dateRange: range };

    }, [transactions, accounts, period, isLoading]);

    const formatCurrency = (value) => {
        const absValue = Math.abs(value || 0);
        return `KES ${absValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    const handleDrillDown = (lineItem, sourceTransactions) => {
        setDrillDownData({
            title: lineItem,
            transactions: sourceTransactions
        });
        setShowDrillDown(true);
    };

    const renderCashFlowLine = (label, amount, sourceTransactions, isTotal = false) => {
        const canDrillDown = sourceTransactions && sourceTransactions.length > 0;
        
        return (
            <div className={`flex justify-between items-center py-2 ${isTotal ? 'font-bold border-t-2 border-slate-300 mt-2 pt-3' : ''}`}>
                <span className="flex items-center gap-2">
                    {label}
                    {canDrillDown && (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0 text-blue-600 hover:text-blue-800"
                            onClick={() => handleDrillDown(label, sourceTransactions)}
                        >
                            <Eye className="h-4 w-4" />
                        </Button>
                    )}
                </span>
                <span className={amount < 0 ? 'text-red-600' : 'text-slate-800'}>
                    {amount < 0 ? `(${formatCurrency(Math.abs(amount))})` : formatCurrency(amount)}
                </span>
            </div>
        );
    };

    const DrillDownModal = () => {
        if (!drillDownData) return null;

        return (
            <Dialog open={showDrillDown} onOpenChange={setShowDrillDown}>
                <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden">
                    <DialogHeader>
                        <DialogTitle className="flex items-center justify-between">
                            <span>Source Transactions: {drillDownData.title}</span>
                            <Button variant="ghost" size="sm" onClick={() => setShowDrillDown(false)}>
                                <X className="h-4 w-4" />
                            </Button>
                        </DialogTitle>
                    </DialogHeader>
                    <div className="overflow-y-auto max-h-[60vh]">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Reference</TableHead>
                                    <TableHead>Description</TableHead>
                                    <TableHead>Account</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {drillDownData.transactions.map((transaction, idx) => (
                                    <TableRow key={idx}>
                                        <TableCell>{new Date(transaction.transaction_date).toLocaleDateString()}</TableCell>
                                        <TableCell className="font-mono text-sm">{transaction.reference_number}</TableCell>
                                        <TableCell>{transaction.description}</TableCell>
                                        <TableCell className="font-mono text-sm">{transaction.account_name}</TableCell>
                                        <TableCell className="text-right font-mono">
                                            {formatCurrency(transaction.amount)}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                    <div className="border-t pt-4">
                        <div className="flex justify-between items-center font-bold">
                            <span>Total {drillDownData.title}:</span>
                            <span>{formatCurrency(drillDownData.transactions.reduce((sum, t) => sum + t.amount, 0))}</span>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        );
    };

    if (isLoading) {
        return (
            <Card>
                <CardContent className="p-8 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p>Loading Cash Flow Statement...</p>
                </CardContent>
            </Card>
        );
    }
    
    if (!reportData || !reportData.hasData) {
        return (
            <Card>
                <CardHeader className="text-center">
                    <CardTitle className="text-xl font-bold">{companyProfile?.company_name || 'Your Company'}</CardTitle>
                    <p className="text-lg font-semibold text-slate-600">Statement of Cash Flows (Direct Method)</p>
                    {dateRange && <p className="text-sm text-slate-500">For the period ended {dateRange.endDate.toLocaleDateString()}</p>}
                </CardHeader>
                <CardContent className="text-center py-8 text-gray-500">
                    <AlertCircle className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                    <p>No cash movement data available for the selected period.</p>
                </CardContent>
            </Card>
        );
    }

    // CRITICAL FIX: Destructure with default empty objects/arrays to prevent crashes.
    const { 
        operations = { items: [], total: 0 }, 
        investing = { items: [], total: 0 }, 
        financing = { items: [], total: 0 }, 
        netChange = 0, 
        startCash = 0, 
        endCash = 0 
    } = reportData;

    return (
        <>
            <Card className="shadow-none border-0">
                <CardHeader className="text-center">
                    <CardTitle className="text-xl font-bold">{companyProfile?.company_name || 'Your Company'}</CardTitle>
                    <p className="text-lg font-semibold text-slate-600">Statement of Cash Flows (Direct Method)</p>
                    {dateRange && <p className="text-sm text-slate-500">For the period ended {dateRange.endDate.toLocaleDateString()}</p>}
                </CardHeader>
                <CardContent>
                    {/* Operating Activities */}
                    <div className="mb-6">
                        <h4 className="font-semibold text-slate-700 mb-3 text-lg">CASH FLOWS FROM OPERATING ACTIVITIES</h4>
                        <div className="pl-4 space-y-1">
                            {/* CRITICAL FIX: Use optional chaining and default to empty array */}
                            {(operations?.items || []).map((item, index) => (
                                <div key={index}>
                                    {renderCashFlowLine(item.name, item.amount, item.sourceTransactions)}
                                </div>
                            ))}
                        </div>
                        {renderCashFlowLine("Net cash from operating activities", operations.total, null, true)}
                    </div>

                    {/* Investing Activities */}
                    <div className="mb-6">
                        <h4 className="font-semibold text-slate-700 mb-3 text-lg">CASH FLOWS FROM INVESTING ACTIVITIES</h4>
                        <div className="pl-4 space-y-1">
                             {/* CRITICAL FIX: Use optional chaining and default to empty array */}
                            {(investing?.items || []).length > 0 ? (
                                investing.items.map((item, index) => (
                                    <div key={index}>
                                        {renderCashFlowLine(item.name, item.amount, item.sourceTransactions)}
                                    </div>
                                ))
                            ) : (
                                <div className="text-slate-500 italic pl-4 py-2">No investing activities in this period</div>
                            )}
                        </div>
                        {renderCashFlowLine("Net cash from investing activities", investing.total, null, true)}
                    </div>

                    {/* Financing Activities */}
                    <div className="mb-6">
                        <h4 className="font-semibold text-slate-700 mb-3 text-lg">CASH FLOWS FROM FINANCING ACTIVITIES</h4>
                        <div className="pl-4 space-y-1">
                            {/* CRITICAL FIX: Use optional chaining and default to empty array */}
                            {(financing?.items || []).length > 0 ? (
                                financing.items.map((item, index) => (
                                    <div key={index}>
                                        {renderCashFlowLine(item.name, item.amount, item.sourceTransactions)}
                                    </div>
                                ))
                            ) : (
                                <div className="text-slate-500 italic pl-4 py-2">No financing activities in this period</div>
                            )}
                        </div>
                        {renderCashFlowLine("Net cash from financing activities", financing.total, null, true)}
                    </div>
                    
                    {/* Net Change */}
                    <div className="bg-slate-50 p-4 rounded-lg border-2 border-slate-200">
                        {renderCashFlowLine("NET INCREASE/(DECREASE) IN CASH", netChange, null, true)}
                        <div className="mt-4 space-y-2 text-slate-700">
                            <div className="flex justify-between">
                                <span>Cash at beginning of period</span>
                                <span>{formatCurrency(startCash)}</span>
                            </div>
                            <div className="flex justify-between font-bold text-lg border-t pt-2">
                                <span>Cash at end of period</span>
                                <span>{formatCurrency(endCash)}</span>
                            </div>
                        </div>
                    </div>

                    <div className="mt-6 p-3 bg-blue-50 rounded-lg border border-blue-200">
                        <p className="text-sm text-blue-800">
                            <strong>Direct Method:</strong> This statement shows actual cash receipts and payments. 
                            Click the eye icon (👁) next to any line item to see the underlying transactions.
                        </p>
                    </div>
                </CardContent>
            </Card>
            
            <DrillDownModal />
        </>
    );
}