import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Smartphone, Wallet, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function TopUpModal({ open, onOpenChange, onSubmit }) {
    const [amount, setAmount] = useState('');
    const [phone, setPhone] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const { toast } = useToast();

    const handleSubmit = async (e) => {
        e.preventDefault();
        const topUpAmount = parseFloat(amount);
        if (!topUpAmount || topUpAmount <= 0) {
            toast({
                title: "Invalid Amount",
                description: "Please enter a valid amount to top up.",
                variant: "destructive",
            });
            return;
        }
        if (!phone || !/^\d{10,12}$/.test(phone)) {
             toast({
                title: "Invalid Phone Number",
                description: "Please enter a valid M-Pesa phone number (e.g., 254712345678).",
                variant: "destructive",
            });
            return;
        }

        setIsProcessing(true);
        await onSubmit({ amount: topUpAmount, phone });
        setIsProcessing(false);
        setAmount('');
        setPhone('');
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="neu-card">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-2xl font-bold text-neu-text-primary">
                        <Wallet className="w-6 h-6 text-neu-accent" />
                        Top Up Your eWallet
                    </DialogTitle>
                    <DialogDescription className="text-neu-text-secondary">
                        Add funds to your eWallet using M-Pesa. You will receive an STK push to complete the payment.
                    </DialogDescription>
                </DialogHeader>
                
                <Alert className="bg-green-50 border-green-200">
                    <Smartphone className="h-4 w-4 text-green-600" />
                    <AlertDescription className="text-green-800">
                        <strong>M-Pesa Only:</strong> eWallet top-ups are exclusively processed through M-Pesa for security and convenience.
                    </AlertDescription>
                </Alert>
                
                <form onSubmit={handleSubmit}>
                    <div className="space-y-6 py-6">
                        <div>
                            <Label htmlFor="amount" className="text-sm font-medium text-neu-text-primary">Amount (KES)</Label>
                            <div className="relative mt-2">
                                <Input
                                    id="amount"
                                    type="number"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    className="neu-inset pl-10"
                                    placeholder="e.g., 1000"
                                    min="100"
                                    required
                                />
                                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-neu-text-secondary">KES</span>
                            </div>
                            <p className="text-xs text-neu-text-secondary mt-1">Minimum top-up amount: KES 100</p>
                        </div>
                        <div>
                            <Label htmlFor="phone" className="text-sm font-medium text-neu-text-primary">M-Pesa Phone Number</Label>
                            <div className="relative mt-2">
                                <Smartphone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neu-text-secondary" />
                                <Input
                                    id="phone"
                                    type="tel"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    className="neu-inset pl-10"
                                    placeholder="e.g., 254712345678"
                                    pattern="254[0-9]{9}"
                                    required
                                />
                            </div>
                            <p className="text-xs text-neu-text-secondary mt-1">Enter your M-Pesa registered phone number</p>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onOpenChange} className="neu-button">
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isProcessing} className="neu-button-interactive">
                            {isProcessing ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Processing M-Pesa...
                                </>
                            ) : (
                                <>
                                    <Smartphone className="mr-2 h-4 w-4" />
                                    Top Up via M-Pesa
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}