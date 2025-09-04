
import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Wallet, Plus, AlertCircle, CheckCircle, Clock, FileText, CreditCard } from 'lucide-react';
import { motion } from 'framer-motion';
import { useToast } from '@/components/ui/use-toast';

// Import components
import EWalletActivationForm from '../components/ewallet/EWalletActivationForm';
import EWalletSummary from '../components/ewallet/EWalletSummary';
import EWalletTransactions from '../components/ewallet/EWalletTransactions';
import TopUpModal from '../components/ewallet/TopUpModal';

// Import entities
import { EWallet as EWalletEntity } from '@/api/entities'; // Renamed to avoid conflict with lucide-react Wallet icon
import { EWalletActivationRequest } from '@/api/entities';
import { User } from '@/api/entities';
import { CompanyProfile } from '@/api/entities';

export default function EWalletPage() {
    const [walletData, setWalletData] = useState(null);
    const [activationRequest, setActivationRequest] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [showTopUpModal, setShowTopUpModal] = useState(false);
    const [user, setUser] = useState(null);
    const [companyProfile, setCompanyProfile] = useState(null);
    const { toast } = useToast();

    const loadEWalletData = useCallback(async () => {
        setIsLoading(true);
        try {
            const userData = await User.me();
            setUser(userData);

            const companyProfiles = await CompanyProfile.filter({ created_by: userData.email });
            const profile = companyProfiles[0];
            setCompanyProfile(profile);

            if (profile?.company_id) {
                // Check if wallet exists
                const wallets = await EWalletEntity.filter({ company_id: profile.company_id });
                if (wallets.length > 0) {
                    setWalletData(wallets[0]);
                    setActivationRequest(null); // Clear any pending activation if wallet is found
                } else {
                    setWalletData(null); // Explicitly set to null if no wallet
                    // Check if activation request exists
                    const requests = await EWalletActivationRequest.filter({ 
                        company_id: profile.company_id 
                    }, '-created_date');
                    if (requests.length > 0) {
                        setActivationRequest(requests[0]);
                    } else {
                        setActivationRequest(null); // Clear activation request if none exists
                    }
                }
            } else {
                setWalletData(null);
                setActivationRequest(null);
            }
        } catch (error) {
            console.error('Failed to load eWallet data:', error);
            toast({
                title: 'Error',
                description: 'Failed to load eWallet information.',
                variant: 'destructive'
            });
            setWalletData(null);
            setActivationRequest(null);
        } finally {
            setIsLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        loadEWalletData();
    }, [loadEWalletData]);

    const handleActivationComplete = () => {
        loadEWalletData(); // Reload data after activation request
    };

    const handleTopUpSubmit = async ({ amount, phone }) => {
        if (!walletData) {
            toast({ title: "Error", description: "eWallet not found.", variant: "destructive" });
            return;
        }

        toast({
            title: "Processing M-Pesa Payment",
            description: "Please check your phone for an STK push to complete the top-up.",
        });

        // This is where you would call the M-Pesa STK push backend function
        console.log(`Initiating top-up of KES ${amount} to ${phone} for wallet ${walletData.id}`);

        // For now, let's simulate the callback and update
        setTimeout(async () => {
            await loadEWalletData();
            setShowTopUpModal(false);
            toast({
                title: "Top-Up Successful",
                description: `Your eWallet has been credited with KES ${amount}.`,
            });
        }, 5000);
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-neu-base p-6">
                <div className="max-w-7xl mx-auto">
                    <div className="animate-pulse space-y-6">
                        <div className="h-8 bg-gray-200 rounded w-1/4"></div>
                        <div className="h-64 bg-gray-200 rounded"></div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-neu-base p-6">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center"
                >
                    <h1 className="text-4xl font-bold text-neu-text-primary mb-2 flex items-center justify-center gap-3">
                        <Wallet className="w-10 h-10 text-neu-accent" />
                        PeakBooks eWallet
                    </h1>
                    <p className="text-neu-text-secondary text-lg">
                        Digital wallet for seamless business payments and transactions
                    </p>
                </motion.div>

                {/* Wallet Status */}
                {walletData ? (
                    // Active Wallet
                    <Tabs defaultValue="summary" className="w-full">
                        <TabsList className="grid w-full grid-cols-3 neu-inset p-1 rounded-2xl">
                            <TabsTrigger value="summary" className="data-[state=active]:neu-button rounded-xl">
                                <CreditCard className="w-4 h-4 mr-2" />
                                Summary
                            </TabsTrigger>
                            <TabsTrigger value="transactions" className="data-[state=active]:neu-button rounded-xl">
                                <FileText className="w-4 h-4 mr-2" />
                                Transactions
                            </TabsTrigger>
                            <TabsTrigger value="topup" className="data-[state=active]:neu-button rounded-xl">
                                <Plus className="w-4 h-4 mr-2" />
                                Top Up
                            </TabsTrigger>
                        </TabsList>

                        <TabsContent value="summary" className="mt-6">
                            <EWalletSummary wallet={walletData} onTopUp={() => setShowTopUpModal(true)} />
                        </TabsContent>

                        <TabsContent value="transactions" className="mt-6">
                            <EWalletTransactions walletId={walletData.id} />
                        </TabsContent>

                        <TabsContent value="topup" className="mt-6">
                            <div className="flex justify-center">
                                <Button 
                                    onClick={() => setShowTopUpModal(true)}
                                    className="neu-button-interactive gap-2 text-lg px-8 py-4"
                                >
                                    <Plus className="w-5 h-5" />
                                    Top Up Wallet
                                </Button>
                            </div>
                        </TabsContent>
                    </Tabs>
                ) : activationRequest ? (
                    // Pending Activation
                    <Card className="neu-card max-w-3xl mx-auto">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Clock className="w-6 h-6 text-yellow-500" />
                                Activation Request Submitted
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between">
                                <span className="font-medium">Request Status:</span>
                                <Badge className={`
                                    ${activationRequest.status === 'submitted' ? 'bg-blue-100 text-blue-800' : ''}
                                    ${activationRequest.status === 'under_review' ? 'bg-yellow-100 text-yellow-800' : ''}
                                    ${activationRequest.status === 'approved' ? 'bg-green-100 text-green-800' : ''}
                                    ${activationRequest.status === 'rejected' ? 'bg-red-100 text-red-800' : ''}
                                `}>
                                    {activationRequest.status.replace('_', ' ').toUpperCase()}
                                </Badge>
                            </div>
                            
                            <div className="flex items-center justify-between">
                                <span className="font-medium">Submitted:</span>
                                <span>{new Date(activationRequest.created_date).toLocaleDateString()}</span>
                            </div>

                            {activationRequest.status === 'rejected' && activationRequest.rejection_reason && (
                                <Alert>
                                    <AlertCircle className="h-4 w-4" />
                                    <AlertDescription>
                                        <strong>Rejection Reason:</strong> {activationRequest.rejection_reason}
                                    </AlertDescription>
                                </Alert>
                            )}

                            <Alert>
                                <Clock className="h-4 w-4" />
                                <AlertDescription>
                                    Your eWallet activation request is being reviewed by our team. 
                                    You will be notified via email once approved. This typically takes 2-3 business days.
                                </AlertDescription>
                            </Alert>

                            {activationRequest.status === 'rejected' && (
                                <div className="text-center pt-4">
                                    <Button 
                                        onClick={() => setActivationRequest(null)}
                                        className="neu-button-interactive"
                                    >
                                        Submit New Request
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                ) : (
                    // No Wallet - Show Activation Form
                    <div>
                        <Alert className="mb-6">
                            <Wallet className="h-4 w-4" />
                            <AlertDescription>
                                <strong>eWallet Activation Required:</strong> To use PeakBooks eWallet, 
                                you need to complete the activation process. This includes document verification 
                                for compliance and security purposes.
                            </AlertDescription>
                        </Alert>
                        
                        <EWalletActivationForm onComplete={handleActivationComplete} />
                    </div>
                )}

                {/* Top Up Modal */}
                <TopUpModal
                    open={showTopUpModal}
                    onOpenChange={setShowTopUpModal}
                    onSubmit={handleTopUpSubmit}
                />
            </div>
        </div>
    );
}
