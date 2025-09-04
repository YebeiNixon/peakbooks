
import React, { useEffect, useState } from 'react';
import { User } from '@/api/entities';
import ChartOfAccountsService from '../services/ChartOfAccountsService';
import { useToast } from '@/components/ui/use-toast';
import { AlertTriangle, CheckCircle, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

/**
 * Component to check and initialize prerequisites for financial operations
 * This ensures chart of accounts is ready before users can create transactions
 */
export default function PrerequisiteChecker({ children, requiresAccounts = true }) {
    const [isChecking, setIsChecking] = useState(true);
    const [needsSetup, setNeedsSetup] = useState(false);
    const [isInitializing, setIsInitializing] = useState(false);
    const [error, setError] = useState(null);
    const { toast } = useToast();

    useEffect(() => {
        checkPrerequisites();
    }, []);

    const checkPrerequisites = async () => {
        if (!requiresAccounts) {
            setIsChecking(false);
            return;
        }

        try {
            const user = await User.me();
            if (!user?.email) {
                setError('User not authenticated');
                return;
            }

            const needsInit = await ChartOfAccountsService.needsInitialization();
            setNeedsSetup(needsInit);

            if (needsInit) {
                console.log('Chart of accounts needs initialization');
            } else {
                console.log('✓ Prerequisites check passed');
            }

        } catch (error) {
            console.error('Error checking prerequisites:', error);
            setError(error.message);
        } finally {
            setIsChecking(false);
        }
    };

    const handleInitialize = async () => {
        setIsInitializing(true);
        setError(null);

        try {
            await ChartOfAccountsService.initializeChartOfAccounts();
            
            toast({
                title: "Success",
                description: "Chart of accounts initialized successfully!",
            });

            setNeedsSetup(false);

        } catch (error) {
            console.error('Error initializing chart of accounts:', error);
            setError(error.message);
            toast({
                title: "Error",
                description: "Failed to initialize chart of accounts. Please try again.",
                variant: "destructive"
            });
        } finally {
            setIsInitializing(false);
        }
    };

    if (isChecking) {
        return (
            <div className="flex items-center justify-center min-h-64">
                <div className="text-center">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-neu-accent" />
                    <p className="text-neu-text-secondary">Checking system prerequisites...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex items-center justify-center min-h-64">
                <Card className="neu-card max-w-md">
                    <CardHeader>
                        <div className="flex items-center gap-2 text-red-600">
                            <AlertTriangle className="w-5 h-5" />
                            <CardTitle>System Error</CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <p className="text-neu-text-secondary mb-4">{error}</p>
                        <Button onClick={checkPrerequisites} className="w-full neu-button-interactive">
                            Try Again
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (needsSetup) {
        return (
            <div className="flex items-center justify-center min-h-64">
                <Card className="neu-card max-w-md">
                    <CardHeader>
                        <div className="flex items-center gap-2 text-amber-600">
                            <AlertTriangle className="w-5 h-5" />
                            <CardTitle>Setup Required</CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <p className="text-neu-text-secondary mb-4">
                            Your chart of accounts needs to be initialized before you can create financial transactions. 
                            This is a one-time setup that creates the standard accounting structure.
                        </p>
                        <Button 
                            onClick={handleInitialize} 
                            disabled={isInitializing}
                            className="w-full neu-button-interactive"
                        >
                            {isInitializing ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                    Initializing...
                                </>
                            ) : (
                                <>
                                    <CheckCircle className="w-4 h-4 mr-2" />
                                    Initialize Chart of Accounts
                                </>
                            )}
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return children;
}
