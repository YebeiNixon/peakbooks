
import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { X, Printer, Send, FileText, Truck } from 'lucide-react';
import RecordPaymentModal from './RecordPaymentModal';
import InvoiceEmailSender from './InvoiceEmailSender';

export default function InvoiceView({ invoice, companyProfile, onBack, onUpdate, onClose, customers = [], bankAccounts = [], invoices = [] }) { // Added invoices to props
    const { toast } = useToast();
    const [isPaymentModalOpen, setPaymentModalOpen] = useState(false);
    const [isEmailModalOpen, setEmailModalOpen] = useState(false);
    const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
    const [isGeneratingDeliveryNote, setIsGeneratingDeliveryNote] = useState(false);

    // DEFENSIVE PROGRAMMING: Ensure arrays exist before using .find()
    const safeCustomers = Array.isArray(customers) ? customers : [];
    const safeBankAccounts = Array.isArray(bankAccounts) ? bankAccounts : [];
    
    const customer = invoice && invoice.customer_id 
        ? safeCustomers.find(c => c && c.id === invoice.customer_id) 
        : null;

    const defaultBankAccount = safeBankAccounts.find(account => 
        account && account.is_default === true
    ) || safeBankAccounts[0] || null;

    const formatCurrency = (amount) => {
        // Use the invoice's currency, fallback to KES
        const currency = invoice?.currency || 'KES';
        const amountToFormat = typeof amount === 'number' ? amount : 0;
        
        try {
             return new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: currency,
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            }).format(amountToFormat);
        } catch (error) {
            // Fallback for unknown currency codes
            return `${currency} ${amountToFormat.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        }
    };

    const handleDownloadPDF = async () => {
        if (!invoice || !companyProfile) {
            toast({ title: "Error", description: "Invoice or company data not loaded.", variant: "destructive" });
            return;
        }
        
        setIsGeneratingPDF(true);
        try {
            const { generateReport } = await import('@/api/functions');
            
            const reportData = {
                reportType: 'invoice',
                branding: { 
                    companyName: companyProfile?.company_name || 'Your Company',
                    logo: companyProfile?.logo_url,
                    address: companyProfile?.address,
                    email: companyProfile?.email,
                    phone: companyProfile?.phone,
                    template: companyProfile?.pdf_template || 'classic' // Pass the selected template
                },
                data: invoice
            };
            
            const response = await generateReport({ reportData, format: 'pdf' });
            
            if (response.data) {
                const blob = new Blob([response.data], { type: 'application/pdf' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `Invoice-${invoice.invoice_number}.pdf`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                window.URL.revokeObjectURL(url);
                
                toast({ title: "Success", description: "PDF downloaded successfully." });
            } else {
                throw new Error('No PDF data received from server');
            }
        } catch (error) {
            console.error('PDF generation error:', error);
            toast({ title: "Error", description: "Failed to generate PDF. Please try again.", variant: "destructive" });
        } finally {
            setIsGeneratingPDF(false);
        }
    };

    const handleDownloadDeliveryNote = async () => {
        if (!invoice || !companyProfile) {
            toast({ title: "Error", description: "Invoice or company data not loaded.", variant: "destructive" });
            return;
        }
        
        setIsGeneratingDeliveryNote(true);
        try {
            const { generateReport } = await import('@/api/functions');
            
            const reportData = {
                reportType: 'delivery_note',
                branding: { 
                    companyName: companyProfile?.company_name || 'Your Company',
                    logo: companyProfile?.logo_url,
                    address: companyProfile?.address,
                    email: companyProfile?.email,
                    phone: companyProfile?.phone,
                    template: companyProfile?.pdf_template || 'classic' // Pass the selected template
                },
                data: invoice
            };
            
            const response = await generateReport({ reportData, format: 'pdf' });
            
            if (response.data) {
                const blob = new Blob([response.data], { type: 'application/pdf' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `DeliveryNote-${invoice.invoice_number}.pdf`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                window.URL.revokeObjectURL(url);
                
                toast({ title: "Success", description: "Delivery note downloaded successfully." });
            } else {
                throw new Error('No PDF data received from server');
            }
        } catch (error) {
            console.error('Delivery note generation error:', error);
            toast({ title: "Error", description: "Failed to generate delivery note. Please try again.", variant: "destructive" });
        } finally {
            setIsGeneratingDeliveryNote(false);
        }
    };

    const handlePrint = () => {
        window.print();
    };
    
    const handlePaymentSuccess = () => {
        setPaymentModalOpen(false);
        onUpdate(); // Re-fetch or update invoice data in parent
        toast({ title: "Success", description: "Payment recorded successfully." });
    };

    return (
        <div className="bg-neu-base p-4 sm:p-6 lg:p-8">
            <style jsx global>{`
                @media print {
                    body * { visibility: hidden; }
                    .invoice-print-area, .invoice-print-area * { visibility: visible; }
                    .invoice-print-area { position: absolute; left: 0; top: 0; width: 100%; }
                    .no-print { display: none !important; }
                }
            `}</style>
            
            {/* Header and Actions */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4 no-print">
                <div>
                    <Button variant="ghost" onClick={onBack} className="neu-button-sm mb-2">
                        <X className="mr-2 h-4 w-4" /> Back to Invoices
                    </Button>
                    <h1 className="text-2xl font-bold text-neu-text-primary">Invoice #{invoice.invoice_number}</h1>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Button onClick={() => setEmailModalOpen(true)} className="neu-button-interactive">
                        <Send className="mr-2 h-4 w-4" /> Send
                    </Button>
                    <Button 
                        onClick={handleDownloadPDF} 
                        variant="outline" 
                        className="neu-button"
                        disabled={isGeneratingPDF}
                    >
                        <FileText className="mr-2 h-4 w-4" /> 
                        {isGeneratingPDF ? 'Generating...' : 'PDF'}
                    </Button>
                    <Button 
                        onClick={handleDownloadDeliveryNote} 
                        variant="outline" 
                        className="neu-button"
                        disabled={isGeneratingDeliveryNote}
                    >
                        <Truck className="mr-2 h-4 w-4" /> 
                        {isGeneratingDeliveryNote ? 'Generating...' : 'Delivery Note'}
                    </Button>
                    <Button onClick={handlePrint} variant="outline" className="neu-button">
                        <Printer className="mr-2 h-4 w-4" /> Print
                    </Button>
                    {invoice.status !== 'paid' && (
                        <Button onClick={() => setPaymentModalOpen(true)} className="neu-button-primary">
                            Record Payment
                        </Button>
                    )}
                </div>
            </div>

            {/* Invoice Content for Display and Print */}
            <div className="invoice-print-area bg-white p-8 rounded-lg shadow-sm border border-gray-200">
                 {/* Header */}
                 <div className="flex justify-between items-start pb-6 border-b">
                    <div className="w-2/3">
                        {companyProfile.logo_url ? (
                            <img src={companyProfile.logo_url} alt="Company Logo" className="h-16 mb-4" />
                        ) : (
                            <h1 className="text-3xl font-bold text-gray-800">{companyProfile.company_name}</h1>
                        )}
                        <p className="text-sm text-gray-600">{companyProfile.address}</p>
                        <p className="text-sm text-gray-600">{companyProfile.email}</p>
                        <p className="text-sm text-gray-600">{companyProfile.phone}</p>
                        {companyProfile.kra_pin && <p className="text-sm text-gray-600">KRA PIN: {companyProfile.kra_pin}</p>}
                    </div>
                    <div className="text-right">
                        <h2 className="text-3xl font-bold uppercase text-gray-700">Invoice</h2>
                        <p className="text-sm text-gray-600"># {invoice.invoice_number}</p>
                    </div>
                </div>

                {/* Bill To & Dates */}
                <div className="flex justify-between items-start mt-8">
                    <div>
                        <p className="font-bold text-gray-700">BILL TO</p>
                        <p className="text-gray-800 font-semibold">{invoice.client_name}</p>
                        <p className="text-gray-600">{invoice.client_address}</p>
                    </div>
                    <div className="text-right">
                        <div className="flex justify-end">
                            <p className="font-bold text-gray-700 w-28 text-left">Invoice Date:</p>
                            <p className="text-gray-600">{new Date(invoice.invoice_date).toLocaleDateString()}</p>
                        </div>
                        <div className="flex justify-end mt-1">
                            <p className="font-bold text-gray-700 w-28 text-left">Due Date:</p>
                            <p className="text-gray-600">{new Date(invoice.due_date).toLocaleDateString()}</p>
                        </div>
                        <div className="flex justify-end mt-2">
                            <p className="font-bold text-gray-700 w-28 text-left">Status:</p>
                             <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                                invoice.status === 'paid' ? 'bg-green-100 text-green-800' :
                                invoice.status === 'partially_paid' ? 'bg-yellow-100 text-yellow-800' :
                                invoice.status === 'due' ? 'bg-red-100 text-red-800' :
                                'bg-gray-100 text-gray-800'
                            }`}>
                                {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1).replace('_', ' ')}
                            </span>
                        </div>
                    </div>
                </div>
                
                {/* Line Items Table */}
                <div className="mt-8">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-gray-100">
                                <th className="p-3 font-bold text-gray-700">Description</th>
                                <th className="p-3 font-bold text-gray-700 text-right">Quantity</th>
                                <th className="p-3 font-bold text-gray-700 text-right">Rate</th>
                                <th className="p-3 font-bold text-gray-700 text-right">Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            {invoice.line_items.map((item, index) => (
                                <tr key={index} className="border-b">
                                    <td className="p-3">{item.description}</td>
                                    <td className="p-3 text-right">{item.quantity}</td>
                                    <td className="p-3 text-right">{formatCurrency(item.unit_price)}</td>
                                    <td className="p-3 text-right">{formatCurrency(item.total)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Totals */}
                <div className="flex justify-end mt-8">
                    <div className="w-full sm:w-1/2 md:w-1/3">
                        <div className="flex justify-between">
                            <p className="text-gray-600">Subtotal:</p>
                            <p className="text-gray-800">{formatCurrency(invoice.subtotal)}</p>
                        </div>
                        <div className="flex justify-between mt-2">
                            <p className="text-gray-600">Tax (16%):</p>
                            <p className="text-gray-800">{formatCurrency(invoice.tax_amount)}</p>
                        </div>
                        {invoice.vat_treatment === 'inclusive' && (
                            <div className="flex justify-between mt-1">
                                <p className="text-xs text-gray-500 italic">(Prices are VAT Inclusive)</p>
                            </div>
                        )}
                         {invoice.payments && invoice.payments.length > 0 &&
                            <div className="flex justify-between mt-2">
                                <p className="text-gray-600">Paid:</p>
                                <p className="text-green-600">-{formatCurrency(invoice.amount_paid)}</p>
                            </div>
                        }
                        <div className="border-t my-2"></div>
                        <div className="flex justify-between font-bold">
                            <p className="text-gray-800 text-lg">Amount Due:</p>
                            <p className="text-gray-800 text-lg">{formatCurrency(invoice.balance_due)}</p>
                        </div>
                    </div>
                </div>
                
                {/* Notes */}
                {companyProfile.default_invoice_message && (
                    <div className="mt-8 border-t pt-4">
                        <p className="font-bold text-gray-700">Notes:</p>
                        <p className="text-sm text-gray-600">{companyProfile.default_invoice_message}</p>
                    </div>
                )}
            </div>

            <RecordPaymentModal
                isOpen={isPaymentModalOpen}
                invoice={invoice}
                onClose={() => setPaymentModalOpen(false)}
                onSuccess={handlePaymentSuccess}
                invoices={invoices}
                customers={customers}
            />
            
            {isEmailModalOpen && (
                <InvoiceEmailSender
                    invoice={invoice}
                    companyProfile={companyProfile}
                    customer={customer}
                    bankAccounts={bankAccounts}
                    defaultBankAccount={defaultBankAccount}
                    onClose={() => setEmailModalOpen(false)}
                />
            )}
        </div>
    );
}
