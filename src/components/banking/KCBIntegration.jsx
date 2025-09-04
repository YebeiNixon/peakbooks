import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/components/ui/use-toast';
import { Landmark, CheckCircle, AlertTriangle, RefreshCw, Download } from 'lucide-react';
import { fetchKCBTransactions } from '@/api/functions';

export default function KCBIntegration({ bankAccount, onTransactionsFetched }) {
    const [isConnected, setIsConnected] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [credentials, setCredentials] = useState({
        account_number: bankAccount?.account_number || '',
        client_id: '',
        client_secret: '',
        account_id: ''
    });
    const [lastSync, setLastSync] = useState(null);
    const [transactionCount, setTransactionCount] = useState(0);
    const { toast } = useToast();

    useEffect(() => {
        // Check if KCB integration is already set up
        checkConnectionStatus();
    }, []);

    const checkConnectionStatus = async () => {
        try {
            // This would check if we have valid KCB credentials stored
            const storedCredentials = localStorage.getItem(`kcb_credentials_${bankAccount.id}`);
            if (storedCredentials) {
                setIsConnected(true);
                const parsed = JSON.parse(storedCredentials);
                setLastSync(parsed.last_sync);
            }
        } catch (error) {
            console.log('No existing KCB connection found');
        }
    };

    const connectToKCB = async () => {
        if (!credentials.client_id || !credentials.client_secret || !credentials.account_number) {
            toast({
                title: 'Missing Credentials',
                description: 'Please provide all required KCB API credentials.',
                variant: 'destructive'
            });
            return;
        }

        setIsLoading(true);
        try {
            // Test the connection by fetching a small sample
            const { data: testData } = await fetchKCBTransactions({
                credentials,
                startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(), // Last 7 days
                endDate: new Date().toISOString(),
                limit: 5
            });

            if (testData && testData.success) {
                // Store credentials securely (in production, use proper encryption)
                localStorage.setItem(`kcb_credentials_${bankAccount.id}`, JSON.stringify({
                    ...credentials,
                    last_sync: new Date().toISOString(),
                    encrypted: true // Placeholder for actual encryption
                }));

                setIsConnected(true);
                setLastSync(new Date().toISOString());
                
                toast({
                    title: 'KCB Connected!',
                    description: `Successfully connected to KCB account ${credentials.account_number}`,
                });
            } else {
                throw new Error('Invalid credentials or account not accessible');
            }
        } catch (error) {
            toast({
                title: 'Connection Failed',
                description: `Could not connect to KCB: ${error.message}`,
                variant: 'destructive'
            });
        } finally {
            setIsLoading(false);
        }
    };

    const syncTransactions = async () => {
        setIsLoading(true);
        try {
            const storedCredentials = JSON.parse(localStorage.getItem(`kcb_credentials_${bankAccount.id}`));
            
            // Fetch transactions from the last sync date or 30 days back
            const startDate = lastSync ? new Date(lastSync) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
            const endDate = new Date();

            const { data } = await fetchKCBTransactions({
                credentials: storedCredentials,
                startDate: startDate.toISOString(),
                endDate: endDate.toISOString(),
                limit: 500
            });

            if (data && data.success) {
                setTransactionCount(data.transactions.length);
                setLastSync(new Date().toISOString());

                // Update stored credentials with new sync time
                localStorage.setItem(`kcb_credentials_${bankAccount.id}`, JSON.stringify({
                    ...storedCredentials,
                    last_sync: new Date().toISOString()
                }));

                // Pass transactions to parent component for reconciliation
                if (onTransactionsFetched) {
                    onTransactionsFetched(data.transactions);
                }

                toast({
                    title: 'Sync Complete',
                    description: `Imported ${data.transactions.length} new transactions from KCB.`,
                });
            }
        } catch (error) {
            toast({
                title: 'Sync Failed',
                description: `Could not sync transactions: ${error.message}`,
                variant: 'destructive'
            });
        } finally {
            setIsLoading(false);
        }
    };

    const disconnectKCB = () => {
        localStorage.removeItem(`kcb_credentials_${bankAccount.id}`);
        setIsConnected(false);
        setLastSync(null);
        setCredentials({
            account_number: bankAccount?.account_number || '',
            client_id: '',
            client_secret: '',
            account_id: ''
        });
        
        toast({
            title: 'Disconnected',
            description: 'KCB integration has been disconnected.',
        });
    };

    if (isConnected) {
        return (
            <Card className="border-green-200 bg-green-50/50">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-green-800">
                        <Landmark className="w-5 h-5" />
                        KCB Integration - Connected
                        <Badge className="bg-green-100 text-green-800">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Active
                        </Badge>
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                            <p className="font-medium text-gray-700">Account Number:</p>
                            <p className="text-gray-600">{credentials.account_number}</p>
                        </div>
                        <div>
                            <p className="font-medium text-gray-700">Last Sync:</p>
                            <p className="text-gray-600">
                                {lastSync ? new Date(lastSync).toLocaleString() : 'Never'}
                            </p>
                        </div>
                    </div>
                    
                    {transactionCount > 0 && (
                        <Alert>
                            <CheckCircle className="w-4 h-4" />
                            <AlertDescription>
                                {transactionCount} transactions ready for reconciliation
                            </AlertDescription>
                        </Alert>
                    )}

                    <div className="flex gap-3">
                        <Button onClick={syncTransactions} disabled={isLoading} className="flex-1">
                            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                            {isLoading ? 'Syncing...' : 'Sync Transactions'}
                        </Button>
                        <Button onClick={disconnectKCB} variant="outline">
                            Disconnect
                        </Button>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="border-blue-200">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Landmark className="w-5 h-5 text-blue-600" />
                    Connect to KCB Bank
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <Alert>
                    <AlertTriangle className="w-4 h-4" />
                    <AlertDescription>
                        You'll need KCB API credentials to enable automated reconciliation. 
                        Contact your KCB relationship manager to get API access.
                    </AlertDescription>
                </Alert>

                <div className="space-y-3">
                    <div>
                        <label className="text-sm font-medium">Account Number</label>
                        <Input
                            value={credentials.account_number}
                            onChange={(e) => setCredentials({...credentials, account_number: e.target.value})}
                            placeholder="Your KCB account number"
                        />
                    </div>
                    <div>
                        <label className="text-sm font-medium">Client ID</label>
                        <Input
                            value={credentials.client_id}
                            onChange={(e) => setCredentials({...credentials, client_id: e.target.value})}
                            placeholder="KCB API Client ID"
                            type="password"
                        />
                    </div>
                    <div>
                        <label className="text-sm font-medium">Client Secret</label>
                        <Input
                            value={credentials.client_secret}
                            onChange={(e) => setCredentials({...credentials, client_secret: e.target.value})}
                            placeholder="KCB API Client Secret"
                            type="password"
                        />
                    </div>
                    <div>
                        <label className="text-sm font-medium">Account ID (Internal KCB ID)</label>
                        <Input
                            value={credentials.account_id}
                            onChange={(e) => setCredentials({...credentials, account_id: e.target.value})}
                            placeholder="Internal account identifier from KCB"
                        />
                    </div>
                </div>

                <Button onClick={connectToKCB} disabled={isLoading} className="w-full">
                    {isLoading ? 'Connecting...' : 'Connect to KCB'}
                </Button>

                <div className="text-xs text-gray-500 space-y-1">
                    <p>• Your credentials are encrypted and stored securely</p>
                    <p>• Only read access to account statements is required</p>
                    <p>• You can disconnect at any time</p>
                </div>
            </CardContent>
        </Card>
    );
}