import React, { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/components/ui/use-toast';
import { Loader2 } from 'lucide-react';
import { Transaction } from '@/api/entities';
import { Invoice } from '@/api/entities';
import { User } from '@/api/entities';
import TransactionAutomationService from '../services/TransactionAutomationService';
import RequestManager from '../utils/RequestManager';
import { DatePicker } from '@/components/ui/date-picker';
import { generateReport } from '@/api/functions';
import { sendEmail } from '@/api/functions';

export default function RecordPaymentModal({ isOpen, invoice, payment, invoices = [], customers = [], bankAccounts = [], onClose, onSuccess }) {
    const [formData, setFormData] = useState({
        customer_id: '',
        payment_date: new Date(),
        amount: '',
        payment_method: 'bank_transfer',
        bank_account_id: '',
        reference_number: ''
    });
    
    const [selectedInvoices, setSelectedInvoices] = useState([]);
    const [invoiceAllocations, setInvoiceAllocations] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { toast } = useToast();

    const customerUnpaidInvoices = useMemo(() => {
        if (!formData.customer_id) return [];
        return invoices.filter(inv => 
            inv.customer_id === formData.customer_id && 
            inv.status !== 'paid' && 
            inv.status !== 'written_off' &&
            inv.balance_due > 0
        );
    }, [formData.customer_id, invoices]);

    const selectedCustomer = useMemo(() => {
        return customers.find(c => c.id === formData.customer_id);
    }, [formData.customer_id, customers]);

    useEffect(() => {
        if (isOpen) {
            if (payment) { // Editing an existing payment
                setFormData({
                    customer_id: payment.customer_id || '',
                    payment_date: payment.transaction_date ? new Date(payment.transaction_date) : new Date(),
                    amount: payment.total_amount || '',
                    payment_method: payment.payment_method || 'bank_transfer',
                    bank_account_id: payment.bank_account_id || '',
                    reference_number: payment.reference_number || ''
                });
                if (payment.invoice_id) {
                    setSelectedInvoices([payment.invoice_id]);
                    setInvoiceAllocations({ [payment.invoice_id]: payment.total_amount });
                }
            } else if (invoice) { // Creating payment for a specific invoice
                setFormData({
                    customer_id: invoice.customer_id || '',
                    payment_date: new Date(),
                    amount: invoice.balance_due || '',
                    payment_method: 'bank_transfer',
                    bank_account_id: bankAccounts.find(b => b.is_default)?.id || '',
                    reference_number: ''
                });
                setSelectedInvoices([invoice.id]);
                setInvoiceAllocations({ [invoice.id]: invoice.balance_due });
            } else { // Creating a new payment from scratch
                setFormData({
                    customer_id: '',
                    payment_date: new Date(),
                    amount: '',
                    payment_method: 'bank_transfer',
                    bank_account_id: bankAccounts.find(b => b.is_default)?.id || '',
                    reference_number: ''
                });
                setSelectedInvoices([]);
                setInvoiceAllocations({});
            }
        }
    }, [isOpen, invoice, payment, bankAccounts]);

    const handleCustomerChange = (customerId) => {
        setFormData(prev => ({ ...prev, customer_id: customerId }));
        setSelectedInvoices([]);
        setInvoiceAllocations({});
    };

    const handleInvoiceToggle = (invoiceId, checked) => {
        if (checked) {
            const inv = customerUnpaidInvoices.find(i => i.id === invoiceId);
            setSelectedInvoices(prev => [...prev, invoiceId]);
            setInvoiceAllocations(prev => ({ 
                ...prev, 
                [invoiceId]: Math.min(inv.balance_due, parseFloat(formData.amount) || 0)
            }));
        } else {
            setSelectedInvoices(prev => prev.filter(id => id !== invoiceId));
            setInvoiceAllocations(prev => {
                const newAllocations = { ...prev };
                delete newAllocations[invoiceId];
                return newAllocations;
            });
        }
    };

    const handleAllocationChange = (invoiceId, amount) => {
        setInvoiceAllocations(prev => ({
            ...prev,
            [invoiceId]: parseFloat(amount) || 0
        }));
    };

    const totalAllocated = Object.values(invoiceAllocations).reduce((sum, amount) => sum + amount, 0);
    const remainingAmount = (parseFloat(formData.amount) || 0) - totalAllocated;

    const generatePaymentReceipt = async (paymentData, customer) => {
        try {
            const reportData = {
                reportType: 'payment_receipt',
                branding: {
                    companyName: 'Your Company', // You might want to pass company profile here
                },
                data: {
                    payment: paymentData,
                    customer: customer,
                    allocations: invoiceAllocations,
                    selectedInvoices: selectedInvoices.map(id => 
                        customerUnpaidInvoices.find(inv => inv.id === id)
                    ).filter(Boolean)
                }
            };

            const response = await generateReport({ reportData, format: 'pdf' });
            return response.data;
        } catch (error) {
            console.error('Error generating receipt:', error);
            throw error;
        }
    };

    const generateCustomerStatement = async (customer) => {
        try {
            const reportData = {
                reportType: 'customer_statement',
                branding: {
                    companyName: 'Your Company',
                },
                data: {
                    customer: customer,
                    invoices: invoices.filter(inv => inv.customer_id === customer.id),
                    transactions: [] // You might want to pass transaction history here
                }
            };

            const response = await generateReport({ reportData, format: 'pdf' });
            return response.data;
        } catch (error) {
            console.error('Error generating statement:', error);
            throw error;
        }
    };

    const handleSubmit = async () => {
        if (!formData.customer_id || !formData.amount) {
            toast({ title: "Error", description: "Customer and amount are required.", variant: "destructive" });
            return;
        }

        if (totalAllocated > parseFloat(formData.amount)) {
            toast({ title: "Error", description: "Total allocations exceed payment amount.", variant: "destructive" });
            return;
        }

        setIsSubmitting(true);
        try {
            const user = await User.me();
            const customer = customers.find(c => c.id === formData.customer_id);

            // Create the main payment transaction
            const transactionData = {
                company_id: user.company_id,
                transaction_date: formData.payment_date.toISOString().split('T')[0],
                description: `Payment from ${customer?.customer_name}${selectedInvoices.length > 0 ? ` for ${selectedInvoices.length} invoice(s)` : ''}`,
                total_amount: parseFloat(formData.amount),
                transaction_type: 'receipt',
                reference_number: formData.reference_number || `PAY-${Date.now()}`,
                status: 'posted',
                customer_id: formData.customer_id,
                payment_method: formData.payment_method,
                bank_account_id: formData.bank_account_id,
                journal_entries: [
                    {
                        account_code: "1010",
                        account_name: "Bank Account",
                        debit_amount: parseFloat(formData.amount),
                        credit_amount: 0,
                        description: `Payment received from ${customer?.customer_name}`
                    },
                    {
                        account_code: "1200",
                        account_name: "Accounts Receivable",
                        debit_amount: 0,
                        credit_amount: totalAllocated,
                        description: `Payment applied to invoices`
                    }
                ]
            };

            // If there's unallocated amount, create additional entry
            if (remainingAmount > 0) {
                transactionData.journal_entries.push({
                    account_code: "2010",
                    account_name: "Customer Deposits",
                    debit_amount: 0,
                    credit_amount: remainingAmount,
                    description: `Unallocated payment from ${customer?.customer_name}`
                });
            }

            const savedTransaction = await Transaction.create(transactionData);

            // Apply payments to selected invoices
            for (const invoiceId of selectedInvoices) {
                const allocation = invoiceAllocations[invoiceId] || 0;
                if (allocation > 0) {
                    const inv = invoices.find(i => i.id === invoiceId);
                    if (inv) {
                        const newPaidAmount = (inv.paid_amount || 0) + allocation;
                        const newBalanceDue = (inv.balance_due || inv.total_amount) - allocation;
                        const newStatus = newBalanceDue <= 0.01 ? 'paid' : 'partially_paid';

                        await Invoice.update(invoiceId, {
                            ...inv,
                            paid_amount: newPaidAmount,
                            balance_due: Math.max(0, newBalanceDue),
                            status: newStatus,
                            payments: [...(inv.payments || []), {
                                transaction_id: savedTransaction.id,
                                payment_date: formData.payment_date.toISOString().split('T')[0],
                                amount: allocation,
                                payment_method: formData.payment_method
                            }]
                        });
                    }
                }
            }

            // Generate and send email with receipt and statement
            if (customer?.email) {
                try {
                    const [receiptPdf, statementPdf] = await Promise.all([
                        generatePaymentReceipt(savedTransaction, customer),
                        generateCustomerStatement(customer)
                    ]);

                    const customerName = customer.customer_name.replace(/[^a-zA-Z0-9]/g, '_');
                    const paymentRef = savedTransaction.reference_number;
                    const today = new Date().toISOString().split('T')[0];

                    await sendEmail({
                        to: customer.email,
                        subject: `Payment Receipt - ${paymentRef}`,
                        body: `Dear ${customer.customer_name},

Thank you for your payment of ${formData.amount} received on ${formData.payment_date.toLocaleDateString()}.

${selectedInvoices.length > 0 ? `This payment has been applied to ${selectedInvoices.length} invoice(s).` : 'This payment has been recorded to your account.'}

Please find attached:
- Payment Receipt
- Updated Account Statement

Thank you for your business!

Best regards,
Your Accounts Team`,
                        attachments: [
                            {
                                filename: `Payment_Receipt_${customerName}_${paymentRef}.pdf`,
                                content: receiptPdf
                            },
                            {
                                filename: `Account_Statement_${customerName}_${today}.pdf`,
                                content: statementPdf
                            }
                        ]
                    });

                    toast({ 
                        title: "Success", 
                        description: `Payment recorded and receipt sent to ${customer.email}` 
                    });
                } catch (emailError) {
                    console.error('Error sending email:', emailError);
                    toast({ 
                        title: "Payment Recorded", 
                        description: "Payment saved successfully, but failed to send email notification.",
                        variant: "default"
                    });
                }
            } else {
                toast({ 
                    title: "Success", 
                    description: "Payment recorded successfully. No email sent (customer email not available)." 
                });
            }
            
            RequestManager.clearCache('invoices');
            RequestManager.clearCache('transactions');

            onSuccess();
        } catch (error) {
            console.error("Error recording payment:", error);
            toast({ 
                title: "Error", 
                description: `Failed to record payment: ${error.message || "Unknown error."}`, 
                variant: "destructive" 
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[600px] neu-card max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{payment ? 'Edit Payment' : 'Record Payment'}</DialogTitle>
                    <DialogDescription>
                        Record a payment and optionally apply it to specific invoices
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="customer">Customer *</Label>
                        <Select
                            value={formData.customer_id}
                            onValueChange={handleCustomerChange}
                            disabled={!!invoice}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select a customer" />
                            </SelectTrigger>
                            <SelectContent>
                                {customers.map(c => (
                                    <SelectItem key={c.id} value={c.id}>{c.customer_name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="payment_date">Payment Date *</Label>
                            <DatePicker
                                date={formData.payment_date}
                                onSelect={(date) => setFormData(prev => ({ ...prev, payment_date: date }))}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="amount">Amount *</Label>
                            <Input
                                id="amount"
                                type="number"
                                step="0.01"
                                value={formData.amount}
                                onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
                            />
                        </div>
                    </div>
                    
                     <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="payment_method">Payment Method</Label>
                            <Select value={formData.payment_method} onValueChange={(value) => setFormData(prev => ({ ...prev, payment_method: value }))}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select method" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                                    <SelectItem value="cash">Cash</SelectItem>
                                    <SelectItem value="mpesa">M-Pesa</SelectItem>
                                    <SelectItem value="cheque">Cheque</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                         <div className="grid gap-2">
                            <Label htmlFor="bank_account">Deposit To</Label>
                            <Select value={formData.bank_account_id} onValueChange={(value) => setFormData(prev => ({ ...prev, bank_account_id: value }))}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select account" />
                                </SelectTrigger>
                                <SelectContent>
                                    {bankAccounts.map(acc => (
                                        <SelectItem key={acc.id} value={acc.id}>{acc.account_name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="reference_number">Reference Number</Label>
                        <Input
                            id="reference_number"
                            value={formData.reference_number}
                            onChange={(e) => setFormData(prev => ({ ...prev, reference_number: e.target.value }))}
                            placeholder="Optional payment reference"
                        />
                    </div>

                    {/* Invoice Allocation Section */}
                    {customerUnpaidInvoices.length > 0 && (
                        <div className="grid gap-2">
                            <Label>Apply Payment to Invoices (Optional)</Label>
                            <div className="border rounded-md p-3 max-h-48 overflow-y-auto">
                                {customerUnpaidInvoices.map(inv => (
                                    <div key={inv.id} className="flex items-center justify-between py-2 border-b last:border-b-0">
                                        <div className="flex items-center space-x-2">
                                            <Checkbox
                                                id={inv.id}
                                                checked={selectedInvoices.includes(inv.id)}
                                                onCheckedChange={(checked) => handleInvoiceToggle(inv.id, checked)}
                                            />
                                            <Label htmlFor={inv.id} className="text-sm">
                                                {inv.invoice_number} - Due: {inv.currency} {inv.balance_due?.toLocaleString()}
                                            </Label>
                                        </div>
                                        {selectedInvoices.includes(inv.id) && (
                                            <Input
                                                type="number"
                                                step="0.01"
                                                className="w-24 h-8"
                                                value={invoiceAllocations[inv.id] || ''}
                                                onChange={(e) => handleAllocationChange(inv.id, e.target.value)}
                                                max={inv.balance_due}
                                            />
                                        )}
                                    </div>
                                ))}
                            </div>
                            {selectedInvoices.length > 0 && (
                                <div className="text-sm text-gray-600 space-y-1">
                                    <div>Payment Amount: {parseFloat(formData.amount) || 0}</div>
                                    <div>Allocated: {totalAllocated}</div>
                                    <div className={remainingAmount < 0 ? 'text-red-600' : 'text-green-600'}>
                                        Unallocated: {remainingAmount}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isSubmitting}>Cancel</Button>
                    <Button onClick={handleSubmit} disabled={isSubmitting}>
                        {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        {payment ? 'Update Payment' : 'Record Payment'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}