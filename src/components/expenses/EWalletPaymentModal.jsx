import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Wallet, CreditCard, AlertCircle } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

const KENYAN_BANKS = [
    { name: 'Kenya Commercial Bank (KCB)', paybill: '522522' },
    { name: 'Equity Bank', paybill: '247247' },
    { name: 'Cooperative Bank', paybill: '400200' },
    { name: 'Absa Bank Kenya', paybill: '303030' },
    { name: 'Standard Chartered Bank', paybill: '329329' },
    { name: 'NCBA Bank', paybill: '228228' },
    { name: 'Diamond Trust Bank (DTB)', paybill: '555666' },
    { name: 'Stanbic Bank', paybill: '100100' },
    { name: 'I&M Bank', paybill: '200200' },
    { name: 'Family Bank', paybill: '224422' },
    { name: 'Sidian Bank', paybill: '323232' },
    { name: 'Bank of Africa', paybill: '210210' },
    { name: 'Chase Bank', paybill: '111000' },
    { name: 'Prime Bank', paybill: '720720' },
    { name: 'NIC Bank', paybill: '111111' }
];

export default function EWalletPaymentModal({ open, onOpenChange, expense, onPaymentComplete }) {
    const [selectedBank, setSelectedBank] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('');
    const [accountNumber, setAccountNumber] = useState('');
    const [accountName, setAccountName] = useState('');
    const [amount, setAmount] = useState(expense?.amount || 0);
    const [isProcessing, setIsProcessing] = useState(false);
    const { toast } = useToast();

    // Mock eWallet balance - in real implementation, this would come from the EWallet entity
    const eWalletBalance = 25000;

    const handlePayment = async () => {
        if (!selectedBank || !paymentMethod || !accountNumber || !accountName || amount <= 0) {
            toast({
                title: 'Missing Information',
                description: 'Please fill in all required fields.',
                variant: 'destructive'
            });
            return;
        }

        if (amount > eWalletBalance) {
            toast({
                title: 'Insufficient Balance',
                description: 'Your eWallet balance is insufficient for this payment.',
                variant: 'destructive'
            });
            return;
        }

        setIsProcessing(true);

        // Simulate payment processing
        try {
            // In real implementation, this would call a backend function to process the payment
            await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate API call

            toast({
                title: 'Payment Processed',
                description: `KES ${amount.toLocaleString()} has been sent to ${accountName}.`,
            });

            // Update expense status and call parent callback
            if (onPaymentComplete) {
                onPaymentComplete(expense, amount);
            }

            onOpenChange(false);
            resetForm();
        } catch (error) {
            toast({
                title: 'Payment Failed',
                description: 'Could not process the payment. Please try again.',
                variant: 'destructive'
            });
        } finally {
            setIsProcessing(false);
        }
    };

    const resetForm = () => {
        setSelectedBank('');
        setPaymentMethod('');
        setAccountNumber('');
        setAccountName('');
        setAmount(expense?.amount || 0);
    };

    const selectedBankData = KENYAN_BANKS.find(bank => bank.name === selectedBank);
    const isPartialPayment = amount < (expense?.amount || 0);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="neu-card border-none max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-neu-text-primary">
                        <Wallet className="w-5 h-5 text-neu-accent" />
                        Pay with eWallet
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                    {/* eWallet Balance */}
                    <div className="neu-inset p-3 rounded-xl">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-neu-text-secondary">Available Balance:</span>
                            <Badge className="neu-button text-neu-accent border-0">
                                KES {eWalletBalance.toLocaleString()}
                            </Badge>
                        </div>
                    </div>

                    {/* Expense Details */}
                    <div className="neu-inset p-3 rounded-xl">
                        <p className="text-sm font-medium text-neu-text-primary">{expense?.description}</p>
                        <p className="text-xs text-neu-text-secondary">
                            Total Amount: KES {expense?.amount?.toLocaleString()}
                        </p>
                    </div>

                    {/* Payment Amount */}
                    <div>
                        <Label htmlFor="amount">Payment Amount</Label>
                        <Input
                            id="amount"
                            type="number"
                            value={amount}
                            onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                            className="neu-inset border-0"
                            max={expense?.amount}
                            min={0}
                        />
                        {isPartialPayment && (
                            <div className="flex items-center gap-1 mt-1">
                                <AlertCircle className="w-3 h-3 text-yellow-500" />
                                <p className="text-xs text-yellow-600">This is a partial payment</p>
                            </div>
                        )}
                    </div>

                    {/* Bank Selection */}
                    <div>
                        <Label htmlFor="bank">Select Bank</Label>
                        <Select value={selectedBank} onValueChange={setSelectedBank}>
                            <SelectTrigger className="neu-button border-0">
                                <SelectValue placeholder="Choose a bank" />
                            </SelectTrigger>
                            <SelectContent className="neu-card border-none">
                                {KENYAN_BANKS.map((bank) => (
                                    <SelectItem key={bank.name} value={bank.name}>
                                        {bank.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {selectedBankData && (
                            <p className="text-xs text-neu-text-secondary mt-1">
                                PayBill: {selectedBankData.paybill}
                            </p>
                        )}
                    </div>

                    {/* Payment Method */}
                    <div>
                        <Label htmlFor="paymentMethod">Payment Method</Label>
                        <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                            <SelectTrigger className="neu-button border-0">
                                <SelectValue placeholder="Choose payment method" />
                            </SelectTrigger>
                            <SelectContent className="neu-card border-none">
                                <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                                <SelectItem value="paybill">PayBill</SelectItem>
                                <SelectItem value="till">Till Number</SelectItem>
                                <SelectItem value="pochi_la_biashara">Pochi la Biashara</SelectItem>
                                <SelectItem value="send_money">Send Money</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Account Details */}
                    <div>
                        <Label htmlFor="accountNumber">
                            {paymentMethod === 'bank_transfer' ? 'Account Number' :
                             paymentMethod === 'paybill' ? 'Account Number' :
                             paymentMethod === 'till' ? 'Till Number' :
                             paymentMethod === 'pochi_la_biashara' ? 'Pochi Number' :
                             paymentMethod === 'send_money' ? 'Phone Number' :
                             'Account Number'}
                        </Label>
                        <Input
                            id="accountNumber"
                            value={accountNumber}
                            onChange={(e) => setAccountNumber(e.target.value)}
                            className="neu-inset border-0"
                            placeholder={
                                paymentMethod === 'send_money' ? '254700000000' :
                                paymentMethod === 'till' ? '123456' :
                                '1234567890'
                            }
                        />
                    </div>

                    <div>
                        <Label htmlFor="accountName">Account Name</Label>
                        <Input
                            id="accountName"
                            value={accountName}
                            onChange={(e) => setAccountName(e.target.value)}
                            className="neu-inset border-0"
                            placeholder="Recipient name"
                        />
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3 pt-4">
                        <Button
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            className="flex-1 neu-button border-0"
                            disabled={isProcessing}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handlePayment}
                            className="flex-1 neu-button-interactive"
                            disabled={isProcessing}
                        >
                            {isProcessing ? (
                                <>Processing...</>
                            ) : (
                                <>
                                    <CreditCard className="w-4 h-4 mr-2" />
                                    Pay KES {amount.toLocaleString()}
                                </>
                            )}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}