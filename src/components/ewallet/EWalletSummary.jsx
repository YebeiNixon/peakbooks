
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Wallet, PlusCircle, TrendingUp, TrendingDown, Smartphone } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

export default function EWalletSummary({ wallet, isLoading, onTopUp, isKenya = true }) {
  if (isLoading) {
    return (
      <div className="neu-card p-6">
        <div className="flex justify-between items-center">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-10 w-28" />
        </div>
        <div className="mt-6">
            <Skeleton className="h-12 w-64" />
            <Skeleton className="h-4 w-48 mt-2" />
        </div>
        <div className="grid grid-cols-2 gap-4 mt-6">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
        </div>
      </div>
    );
  }

  if (!wallet) {
    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle>eWallet Not Found</CardTitle>
            </CardHeader>
            <CardContent>
                <p>An eWallet has not been set up for this account yet.</p>
            </CardContent>
        </Card>
    );
  }

  return (
    <div className="neu-card p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
                <CardTitle className="text-3xl font-bold text-neu-text-primary flex items-center gap-3">
                    <div className="w-12 h-12 neu-button rounded-3xl flex items-center justify-center">
                        <Wallet className="w-6 h-6 text-neu-accent" />
                    </div>
                    <span>PeakBooks eWallet</span>
                </CardTitle>
                <CardDescription className="text-neu-text-secondary mt-2">Your secure digital wallet for seamless business payments.</CardDescription>
            </div>
            <Button
                onClick={onTopUp}
                className="neu-button-interactive px-6 py-4 rounded-2xl font-medium"
                disabled={!isKenya}
                title={!isKenya ? "Top-up via M-Pesa is only available in Kenya." : "Top Up eWallet via M-Pesa"}
            >
                <Smartphone className="w-5 h-5 mr-2" />
                Top Up via M-Pesa
            </Button>
        </div>
        <div className="mt-8">
            <p className="text-neu-text-secondary text-sm">Current eWallet Balance</p>
            <p className="text-5xl font-bold text-neu-text-primary">
                {wallet.currency} {wallet.balance?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
            <div className="neu-inset p-4 rounded-2xl flex items-center gap-4">
                <div className="neu-button p-3 rounded-xl">
                    <TrendingUp className="w-5 h-5 text-green-500" />
                </div>
                <div>
                    <p className="text-sm text-neu-text-secondary">Total Top-ups (M-Pesa)</p>
                    <p className="text-lg font-semibold text-neu-text-primary">KES {wallet.total_topped_up?.toLocaleString()}</p>
                </div>
            </div>
            <div className="neu-inset p-4 rounded-2xl flex items-center gap-4">
                 <div className="neu-button p-3 rounded-xl">
                    <TrendingDown className="w-5 h-5 text-red-500" />
                </div>
                <div>
                    <p className="text-sm text-neu-text-secondary">Total Spent</p>
                    <p className="text-lg font-semibold text-neu-text-primary">KES {wallet.total_spent?.toLocaleString()}</p>
                </div>
            </div>
        </div>
        
        <div className="mt-6 p-4 bg-blue-50 rounded-xl">
            <p className="text-sm text-blue-800">
                <strong>Note:</strong> eWallet top-ups are processed via M-Pesa only. You'll receive an STK push notification to complete payments.
            </p>
        </div>
    </div>
  );
}
