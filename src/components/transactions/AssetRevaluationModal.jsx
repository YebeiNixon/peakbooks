import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/use-toast';
import { Transaction } from '@/api/entities';
import { TrendingUp, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

export default function AssetRevaluationModal({ isOpen, onClose, accounts, onSuccess }) {
    const [formData, setFormData] = useState({
        asset_account: '',
        current_book_value: '',
        new_fair_value: '',
        valuer_name: '',
        valuation_date: new Date().toISOString().split('T')[0],
        description: '',
        reference_number: ''
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { toast } = useToast();

    // Filter only asset accounts
    const assetAccounts = accounts.filter(acc => 
        acc.account_type === 'asset' && 
        acc.is_active && 
        !acc.account_name.toLowerCase().includes('accumulated depreciation')
    );

    const revaluationAmount = parseFloat(formData.new_fair_value) - parseFloat(formData.current_book_value);

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (revaluationAmount <= 0) {
            toast({
                title: "Invalid Revaluation",
                description: "New fair value must be higher than current book value for upward revaluation.",
                variant: "destructive"
            });
            return;
        }

        if (!formData.valuer_name.trim()) {
            toast({
                title: "Valuer Required",
                description: "Professional valuation is required for asset revaluation.",
                variant: "destructive"
            });
            return;
        }

        setIsSubmitting(true);

        try {
            const selectedAsset = assetAccounts.find(acc => acc.account_code === formData.asset_account);
            
            // Check if Revaluation Surplus account exists, create description for manual creation if not
            const revaluationSurplusAccount = accounts.find(acc => 
                acc.account_name.toLowerCase().includes('revaluation surplus') || 
                acc.account_code === '3500'
            );

            if (!revaluationSurplusAccount) {
                toast({
                    title: "Account Missing",
                    description: "Please create 'Revaluation Surplus' account (Code: 3500, Type: Equity) first.",
                    variant: "destructive"
                });
                setIsSubmitting(false);
                return;
            }

            const transactionData = {
                transaction_date: formData.valuation_date,
                reference_number: formData.reference_number || `REVAL-${Date.now()}`,
                description: `Asset Revaluation: ${selectedAsset.account_name} - ${formData.description || 'Professional revaluation'}`,
                total_amount: revaluationAmount,
                currency: "KES",
                transaction_type: "adjustment",
                journal_entries: [
                    {
                        account_code: formData.asset_account,
                        account_name: selectedAsset.account_name,
                        debit_amount: revaluationAmount,
                        credit_amount: 0,
                        description: `Upward revaluation per ${formData.valuer_name}`
                    },
                    {
                        account_code: revaluationSurplusAccount.account_code,
                        account_name: revaluationSurplusAccount.account_name,
                        debit_amount: 0,
                        credit_amount: revaluationAmount,
                        description: "Revaluation surplus from asset revaluation"
                    }
                ],
                status: "posted"
            };

            await Transaction.create(transactionData);
            
            toast({
                title: "Revaluation Recorded",
                description: `Asset revaluation of KES ${revaluationAmount.toLocaleString()} has been recorded.`
            });

            onSuccess();
            onClose();
            
        } catch (error) {
            console.error("Failed to record revaluation:", error);
            toast({
                title: "Error",
                description: "Failed to record asset revaluation. Please try again.",
                variant: "destructive"
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-green-600" />
                        Asset Revaluation (IFRS Compliant)
                    </DialogTitle>
                </DialogHeader>

                <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                        <strong>IFRS Requirement:</strong> Asset revaluations must be based on professional 
                        valuations and recorded in Revaluation Surplus (not P&L). Ensure you have proper 
                        documentation to support this revaluation.
                    </AlertDescription>
                </Alert>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <Label>Asset to Revalue</Label>
                            <Select
                                value={formData.asset_account}
                                onValueChange={(value) => setFormData(prev => ({...prev, asset_account: value}))}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select asset account" />
                                </SelectTrigger>
                                <SelectContent>
                                    {assetAccounts.map(account => (
                                        <SelectItem key={account.account_code} value={account.account_code}>
                                            {account.account_code} - {account.account_name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div>
                            <Label>Valuation Date</Label>
                            <Input
                                type="date"
                                value={formData.valuation_date}
                                onChange={(e) => setFormData(prev => ({...prev, valuation_date: e.target.value}))}
                                required
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <Label>Current Book Value (KES)</Label>
                            <Input
                                type="number"
                                step="0.01"
                                value={formData.current_book_value}
                                onChange={(e) => setFormData(prev => ({...prev, current_book_value: e.target.value}))}
                                placeholder="0.00"
                                required
                            />
                        </div>

                        <div>
                            <Label>New Fair Value (KES)</Label>
                            <Input
                                type="number"
                                step="0.01"
                                value={formData.new_fair_value}
                                onChange={(e) => setFormData(prev => ({...prev, new_fair_value: e.target.value}))}
                                placeholder="0.00"
                                required
                            />
                        </div>
                    </div>

                    {revaluationAmount > 0 && (
                        <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                            <p className="text-green-800 font-semibold">
                                Revaluation Increase: KES {revaluationAmount.toLocaleString()}
                            </p>
                            <p className="text-green-600 text-sm">
                                This amount will be credited to Revaluation Surplus (Equity).
                            </p>
                        </div>
                    )}

                    <div>
                        <Label>Professional Valuer Name</Label>
                        <Input
                            value={formData.valuer_name}
                            onChange={(e) => setFormData(prev => ({...prev, valuer_name: e.target.value}))}
                            placeholder="e.g., ABC Valuers Ltd"
                            required
                        />
                    </div>

                    <div>
                        <Label>Reference Number (Optional)</Label>
                        <Input
                            value={formData.reference_number}
                            onChange={(e) => setFormData(prev => ({...prev, reference_number: e.target.value}))}
                            placeholder="Auto-generated if left blank"
                        />
                    </div>

                    <div>
                        <Label>Description</Label>
                        <Textarea
                            value={formData.description}
                            onChange={(e) => setFormData(prev => ({...prev, description: e.target.value}))}
                            placeholder="Professional revaluation based on current market conditions..."
                            rows={3}
                        />
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                        <Button type="button" variant="outline" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? "Recording..." : "Record Revaluation"}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}