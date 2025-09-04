import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, Download, CheckCircle2, AlertCircle, Search, Filter, RefreshCw } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { Transaction } from '@/api/entities';
import { BankAccount } from '@/api/entities';
import BankStatementUploader from './BankStatementUploader';
import { motion, AnimatePresence } from 'framer-motion';

export default function EnhancedBankReconciliation() {
    const [bankAccounts, setBankAccounts] = useState([]);
    const [selectedAccount, setSelectedAccount] = useState('');
    const [transactions, setTransactions] = useState([]);
    const [statementTransactions, setStatementTransactions] = useState([]);
    const [matchedTransactions, setMatchedTransactions] = useState([]);
    const [unmatchedBook, setUnmatchedBook] = useState([]);
    const [unmatchedStatement, setUnmatchedStatement] = useState([]);
    
    const [isLoading, setIsLoading] = useState(false);
    const [showUploader, setShowUploader] = useState(false);
    const [showNewTransactionModal, setShowNewTransactionModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');
    const [autoMatchingInProgress, setAutoMatchingInProgress] = useState(false);
    
    const { toast } = useToast();

    const performReconciliation = useCallback((bookTxns, statementTxns) => {
        const matched = [];
        const unmatchedBookTxns = [...bookTxns];
        const unmatchedStatementTxns = [...statementTxns];

        // Auto-matching logic - match by amount and date (within 3 days)
        statementTxns.forEach((stmtTxn, stmtIndex) => {
            const potentialMatches = unmatchedBookTxns.filter(bookTxn => {
                const amountMatch = Math.abs(Math.abs(bookTxn.total_amount) - Math.abs(stmtTxn.amount)) < 0.01;
                const dateMatch = Math.abs(new Date(bookTxn.transaction_date) - new Date(stmtTxn.date)) <= 3 * 24 * 60 * 60 * 1000;
                return amountMatch && dateMatch;
            });

            if (potentialMatches.length === 1) {
                const bookTxn = potentialMatches[0];
                matched.push({
                    book_transaction: bookTxn,
                    statement_transaction: stmtTxn,
                    match_confidence: 'high',
                    auto_matched: true
                });

                // Remove from unmatched lists
                const bookIndex = unmatchedBookTxns.findIndex(t => t.id === bookTxn.id);
                if (bookIndex > -1) unmatchedBookTxns.splice(bookIndex, 1);
                
                const stmtIdx = unmatchedStatementTxns.findIndex(t => 
                    t.amount === stmtTxn.amount && t.date === stmtTxn.date && t.description === stmtTxn.description
                );
                if (stmtIdx > -1) unmatchedStatementTxns.splice(stmtIdx, 1);
            }
        });

        setMatchedTransactions(matched);
        setUnmatchedBook(unmatchedBookTxns);
        setUnmatchedStatement(unmatchedStatementTxns);
    }, []);

    const loadBankAccounts = useCallback(async () => {
        try {
            const accounts = await BankAccount.list();
            setBankAccounts(accounts);
            if (accounts.length > 0 && !selectedAccount) {
                setSelectedAccount(accounts[0].id);
            }
        } catch (error) {
            console.error('Error loading bank accounts:', error);
            toast({ title: "Error", description: "Failed to load bank accounts.", variant: "destructive" });
        }
    }, [selectedAccount, toast]);

    const loadTransactions = useCallback(async () => {
        if (!selectedAccount) return;
        
        setIsLoading(true);
        try {
            // Load book transactions for the selected account
            const bookTransactions = await Transaction.filter({ 
                account_id: selectedAccount,
                transaction_date: { $gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] } // Last 90 days
            });
            
            setTransactions(bookTransactions);
            performReconciliation(bookTransactions, statementTransactions);
        } catch (error) {
            console.error('Error loading transactions:', error);
            toast({ title: "Error", description: "Failed to load transactions.", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    }, [selectedAccount, statementTransactions, performReconciliation, toast]);

    const handleStatementUpload = useCallback((uploadedTransactions) => {
        setStatementTransactions(uploadedTransactions);
        performReconciliation(transactions, uploadedTransactions);
        setShowUploader(false);
        toast({ title: "Success", description: `Uploaded ${uploadedTransactions.length} statement transactions.` });
    }, [transactions, performReconciliation, toast]);

    useEffect(() => {
        loadBankAccounts();
    }, [loadBankAccounts]);

    useEffect(() => {
        if (selectedAccount) {
            loadTransactions();
        }
    }, [selectedAccount, loadTransactions]);

    const handleManualMatch = (bookTxn, stmtTxn) => {
        const newMatch = {
            book_transaction: bookTxn,
            statement_transaction: stmtTxn,
            match_confidence: 'manual',
            auto_matched: false
        };

        setMatchedTransactions(prev => [...prev, newMatch]);
        setUnmatchedBook(prev => prev.filter(t => t.id !== bookTxn.id));
        setUnmatchedStatement(prev => prev.filter(t => 
            !(t.amount === stmtTxn.amount && t.date === stmtTxn.date && t.description === stmtTxn.description)
        ));

        toast({ title: "Success", description: "Transactions matched manually." });
    };

    const handleUnmatch = (matchedPair) => {
        setMatchedTransactions(prev => prev.filter(m => 
            m.book_transaction.id !== matchedPair.book_transaction.id
        ));
        setUnmatchedBook(prev => [...prev, matchedPair.book_transaction]);
        setUnmatchedStatement(prev => [...prev, matchedPair.statement_transaction]);
        
        toast({ title: "Success", description: "Transaction pair unmatched." });
    };

    const getReconciliationSummary = () => {
        const bookBalance = unmatchedBook.reduce((sum, txn) => sum + txn.total_amount, 0);
        const statementBalance = unmatchedStatement.reduce((sum, txn) => sum + txn.amount, 0);
        const difference = bookBalance - statementBalance;
        
        return {
            matchedCount: matchedTransactions.length,
            unmatchedBookCount: unmatchedBook.length,
            unmatchedStatementCount: unmatchedStatement.length,
            bookBalance,
            statementBalance,
            difference,
            isReconciled: Math.abs(difference) < 0.01
        };
    };

    const summary = getReconciliationSummary();

    const formatCurrency = (amount) => `KES ${Math.abs(amount).toLocaleString(undefined, {minimumFractionDigits: 2})}`;

    return (
        <div className="space-y-6">
            {/* Header Controls */}
            <Card className="neu-card">
                <CardHeader>
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <CardTitle className="flex items-center gap-2">
                            <CheckCircle2 className="w-6 h-6 text-neu-accent" />
                            Enhanced Bank Reconciliation
                        </CardTitle>
                        <div className="flex gap-2 flex-wrap">
                            <Button variant="outline" onClick={() => setShowUploader(true)} className="neu-button">
                                <Upload className="w-4 h-4 mr-2" />
                                Upload Statement
                            </Button>
                            <Button variant="outline" onClick={loadTransactions} disabled={isLoading} className="neu-button">
                                <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                                Refresh
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="text-sm font-medium">Bank Account</label>
                            <Select value={selectedAccount} onValueChange={setSelectedAccount}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select account" />
                                </SelectTrigger>
                                <SelectContent>
                                    {bankAccounts.map(account => (
                                        <SelectItem key={account.id} value={account.id}>
                                            {account.account_name} - {account.account_number}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <label className="text-sm font-medium">Search Transactions</label>
                            <div className="relative">
                                <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                <Input 
                                    placeholder="Search by description..." 
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pl-10"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="text-sm font-medium">Filter Status</label>
                            <Select value={filterStatus} onValueChange={setFilterStatus}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Transactions</SelectItem>
                                    <SelectItem value="matched">Matched Only</SelectItem>
                                    <SelectItem value="unmatched">Unmatched Only</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Reconciliation Summary */}
            <Card className={`neu-card ${summary.isReconciled ? 'border-green-200 bg-green-50' : 'border-yellow-200 bg-yellow-50'}`}>
                <CardContent className="p-6">
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-center">
                        <div>
                            <p className="text-sm text-neu-text-secondary">Matched</p>
                            <p className="text-2xl font-bold text-green-600">{summary.matchedCount}</p>
                        </div>
                        <div>
                            <p className="text-sm text-neu-text-secondary">Book Unmatched</p>
                            <p className="text-2xl font-bold text-orange-600">{summary.unmatchedBookCount}</p>
                        </div>
                        <div>
                            <p className="text-sm text-neu-text-secondary">Statement Unmatched</p>
                            <p className="text-2xl font-bold text-red-600">{summary.unmatchedStatementCount}</p>
                        </div>
                        <div>
                            <p className="text-sm text-neu-text-secondary">Difference</p>
                            <p className={`text-2xl font-bold ${Math.abs(summary.difference) < 0.01 ? 'text-green-600' : 'text-red-600'}`}>
                                {formatCurrency(summary.difference)}
                            </p>
                        </div>
                        <div>
                            <p className="text-sm text-neu-text-secondary">Status</p>
                            <div className="flex justify-center mt-1">
                                {summary.isReconciled ? 
                                    <Badge className="bg-green-100 text-green-800">Reconciled</Badge> :
                                    <Badge className="bg-yellow-100 text-yellow-800">Pending</Badge>
                                }
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Matched Transactions */}
            {matchedTransactions.length > 0 && (
                <Card className="neu-card">
                    <CardHeader>
                        <CardTitle className="text-green-700">Matched Transactions ({matchedTransactions.length})</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Book Description</TableHead>
                                    <TableHead>Statement Description</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                    <TableHead>Match Type</TableHead>
                                    <TableHead>Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {matchedTransactions.map((match, index) => (
                                    <TableRow key={index} className="bg-green-50">
                                        <TableCell>{new Date(match.book_transaction.transaction_date).toLocaleDateString()}</TableCell>
                                        <TableCell>{match.book_transaction.description}</TableCell>
                                        <TableCell>{match.statement_transaction.description}</TableCell>
                                        <TableCell className="text-right">{formatCurrency(match.book_transaction.total_amount)}</TableCell>
                                        <TableCell>
                                            <Badge className={match.auto_matched ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}>
                                                {match.auto_matched ? 'Auto' : 'Manual'}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <Button variant="ghost" size="sm" onClick={() => handleUnmatch(match)}>
                                                Unmatch
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            )}

            {/* Unmatched Transactions */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Unmatched Book Transactions */}
                <Card className="neu-card">
                    <CardHeader>
                        <CardTitle className="text-orange-700">Unmatched Book Transactions ({unmatchedBook.length})</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Description</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {unmatchedBook.map((txn) => (
                                    <TableRow key={txn.id} className="bg-orange-50">
                                        <TableCell>{new Date(txn.transaction_date).toLocaleDateString()}</TableCell>
                                        <TableCell>{txn.description}</TableCell>
                                        <TableCell className="text-right">{formatCurrency(txn.total_amount)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                        {unmatchedBook.length === 0 && (
                            <div className="text-center py-4 text-neu-text-secondary">
                                All book transactions matched!
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Unmatched Statement Transactions */}
                <Card className="neu-card">
                    <CardHeader>
                        <CardTitle className="text-red-700">Unmatched Statement Transactions ({unmatchedStatement.length})</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Description</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {unmatchedStatement.map((txn, index) => (
                                    <TableRow key={index} className="bg-red-50">
                                        <TableCell>{new Date(txn.date).toLocaleDateString()}</TableCell>
                                        <TableCell>{txn.description}</TableCell>
                                        <TableCell className="text-right">{formatCurrency(txn.amount)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                        {unmatchedStatement.length === 0 && (
                            <div className="text-center py-4 text-neu-text-secondary">
                                {statementTransactions.length === 0 ? 
                                    "Upload a bank statement to begin reconciliation" :
                                    "All statement transactions matched!"
                                }
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Statement Upload Dialog */}
            <Dialog open={showUploader} onOpenChange={setShowUploader}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Upload Bank Statement</DialogTitle>
                    </DialogHeader>
                    <BankStatementUploader onUploadSuccess={handleStatementUpload} />
                </DialogContent>
            </Dialog>
        </div>
    );
}