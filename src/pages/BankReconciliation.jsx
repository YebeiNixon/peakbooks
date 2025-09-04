
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import StatementUploader from '../components/reconciliation/StatementUploader';
import ReconciliationWorkspace from '../components/reconciliation/ReconciliationWorkspace';
import { BankAccount } from '@/api/entities';
import { Transaction } from '@/api/entities';
import { Landmark, UploadCloud, AlertCircle } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import KCBIntegration from '../components/banking/KCBIntegration';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import MPesaIntegration from '../components/reconciliation/MPesaIntegration';

export default function BankReconciliationPage() {
    const [bankAccounts, setBankAccounts] = useState([]);
    const [selectedAccountId, setSelectedAccountId] = useState(null);
    const [peakBooksTransactions, setPeakBooksTransactions] = useState([]);
    const [bankStatementTransactions, setBankStatementTransactions] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const { toast } = useToast();
    const [activeTab, setActiveTab] = useState('reconciliation'); // Controls the active tab

    useEffect(() => {
        const loadInitialData = async () => {
            setIsLoading(true);
            try {
                const accounts = await BankAccount.list();
                const transactions = await Transaction.filter({ status: 'posted' }); // Fetch all posted transactions
                setBankAccounts(accounts);
                setPeakBooksTransactions(transactions); // This is the full list of peak books transactions
            } catch (error) {
                toast({ title: 'Error', description: 'Could not load accounts or transactions.', variant: 'destructive' });
            } finally {
                setIsLoading(false);
            }
        };
        loadInitialData();
    }, [toast]);

    const handleStatementUpload = (statementData) => {
        setBankStatementTransactions(statementData);
        toast({ title: 'Success', description: `Successfully imported ${statementData.length} bank transactions.` });
        setActiveTab('reconciliation'); // Switch to reconciliation tab after upload
    };

    const handleKCBTransactionsFetched = (kcbTransactions) => {
        // Transform KCB transactions to our bank statement format
        const transformedTransactions = kcbTransactions.map(tx => ({
            date: tx.date,
            description: tx.description,
            amount: tx.amount,
            reference: tx.reference,
            bank_reference: tx.bank_reference
        }));
        
        setBankStatementTransactions(transformedTransactions);
        toast({
            title: 'KCB Sync Complete',
            description: `${transformedTransactions.length} transactions imported from KCB and ready for reconciliation.`
        });
        setActiveTab('reconciliation'); // Switch to reconciliation tab after KCB sync
    };

    const handleMpesaImport = (mpesaTransactions) => {
        // Assuming M-Pesa transactions also go into bankStatementTransactions for reconciliation
        setBankStatementTransactions(mpesaTransactions);
        toast({
            title: 'M-Pesa Sync Complete',
            description: `${mpesaTransactions.length} transactions imported from M-Pesa and ready for reconciliation.`
        });
        setActiveTab('reconciliation'); // Switch to reconciliation tab after M-Pesa import
    };

    const selectedAccount = bankAccounts.find(acc => acc.id === selectedAccountId);

    const getFilteredPeakBooksTransactions = () => {
        if (!selectedAccountId) return [];
        // Filter peak books transactions to only include those belonging to the selected bank account
        return peakBooksTransactions.filter(tx => tx.bank_account_id === selectedAccountId);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 sm:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto">
                <header className="mb-8">
                    <h1 className="text-4xl font-bold text-slate-800 mb-2">Bank Reconciliation</h1>
                    <p className="text-slate-600">Reconcile your bank statements with recorded transactions</p>
                </header>

                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="reconciliation">Reconciliation</TabsTrigger>
                        <TabsTrigger value="statement-upload">Statement Upload</TabsTrigger>
                        <TabsTrigger value="mpesa-integration">M-Pesa Integration</TabsTrigger>
                    </TabsList>

                    <TabsContent value="reconciliation" className="mt-6">
                        {isLoading ? (
                            <div className="text-center p-12">Loading Bank Accounts...</div>
                        ) : (
                            <div className="space-y-8">
                                <Card className="max-w-2xl mx-auto">
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2"><Landmark /> Select Account to Reconcile</CardTitle>
                                        <CardDescription>Choose a bank account to begin reconciliation.</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-6">
                                        {bankAccounts.length > 0 ? (
                                            <Select onValueChange={(value) => {
                                                setSelectedAccountId(value);
                                                setBankStatementTransactions([]); // Clear previous bank statement data when account changes
                                            }} value={selectedAccountId || ''}>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select a bank account..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {bankAccounts.map(acc => (
                                                        <SelectItem key={acc.id} value={acc.id}>
                                                            {acc.account_name} ({acc.bank_name} - {acc.account_number})
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        ) : (
                                            <div className="text-center py-8 text-gray-500 border rounded-lg">
                                                <AlertCircle className="mx-auto w-10 h-10 mb-2 text-yellow-500" />
                                                <p className="font-semibold">No Bank Accounts Found</p>
                                                <p className="text-sm">Please add a bank account in Settings to start reconciliation.</p>
                                            </div>
                                        )}
                                        {selectedAccountId && !bankStatementTransactions.length && (
                                            <div className="text-center py-4 text-gray-600">
                                                <UploadCloud className="mx-auto w-8 h-8 mb-2" />
                                                <p>Please upload a statement or connect an integration to proceed with reconciliation.</p>
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>

                                {selectedAccountId && selectedAccount && selectedAccount.bank_name.toLowerCase().includes('kcb') && (
                                    <div className="max-w-2xl mx-auto">
                                        <KCBIntegration 
                                            bankAccount={selectedAccount} 
                                            onTransactionsFetched={handleKCBTransactionsFetched}
                                        />
                                    </div>
                                )}

                                {selectedAccountId && bankStatementTransactions.length > 0 && (
                                    <ReconciliationWorkspace
                                        bankAccount={selectedAccount}
                                        bankTransactions={bankStatementTransactions}
                                        peakBooksTransactions={getFilteredPeakBooksTransactions()}
                                        onFinish={() => {
                                            setBankStatementTransactions([]); // Clear statement after finishing reconciliation
                                            setSelectedAccountId(null); // Reset selected account
                                            // Optionally, switch to another tab or show a success message
                                            toast({ title: 'Reconciliation Complete', description: 'The reconciliation process has been finalized.' });
                                            // Could keep on reconciliation tab or switch to 'statement-upload' for next task
                                        }}
                                    />
                                )}
                            </div>
                        )}
                    </TabsContent>

                    <TabsContent value="statement-upload" className="mt-6">
                        <Card className="max-w-2xl mx-auto">
                            <CardHeader>
                                <CardTitle>Upload Bank Statement</CardTitle>
                                <p className="text-sm text-gray-600">
                                    Upload your bank statement in CSV or OFX format to automatically import transactions
                                </p>
                            </CardHeader>
                            <CardContent>
                                <StatementUploader onUpload={handleStatementUpload} />
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="mpesa-integration" className="mt-6">
                        <Card className="max-w-2xl mx-auto">
                            <CardHeader>
                                <CardTitle>M-Pesa Integration</CardTitle>
                                <p className="text-sm text-gray-600">
                                    Connect to M-Pesa to automatically fetch and reconcile transactions.
                                </p>
                            </CardHeader>
                            <CardContent>
                                <MPesaIntegration
                                    onTransactionImport={handleMpesaImport}
                                    // The outline suggested passing 'transactions', but MPesaIntegration typically fetches new ones.
                                    // If 'transactions' refers to existing internal transactions for pre-matching or lookup, it should be clarified by the MPesaIntegration component's needs.
                                    // For now, based on 'onTransactionImport', we assume it's for importing.
                                />
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
}
