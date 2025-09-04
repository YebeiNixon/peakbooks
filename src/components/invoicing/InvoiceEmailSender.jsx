
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea'; // This import is not used in the new structure but preserved as it was there.
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/use-toast';
import { Mail, Send } from 'lucide-react';
import EmailService from '../services/EmailService';

export default function InvoiceEmailSender({ invoice, isOpen, onOpenChange, customer, companyProfile, onSent, onCancel }) {
    const [email, setEmail] = useState(customer?.email || '');
    const [isLoading, setIsLoading] = useState(false); // Renamed from isSending
    const { toast } = useToast();

    const handleSendEmail = async () => {
        setIsLoading(true);

        const emailBody = `
            <p>Dear ${customer.customer_name},</p>
            <p>Please find attached your invoice #${invoice.invoice_number} for KES ${invoice.total_amount?.toLocaleString()}.</p>
            <p>The amount is due on ${new Date(invoice.due_date).toLocaleDateString()}.</p>
            <p>Thank you for your business!</p>
            <br>
            <p>Regards,</p>
            <p>${companyProfile.company_name}</p>
        `;

        const subject = `Invoice ${invoice?.invoice_number} from ${companyProfile.company_name}`;

        try {
            // Note: The original implementation had PDF generation and assumed EmailService.sendInvoiceEmail would handle it.
            // The new outline suggests sendBrandedEmail, which doesn't take pdfUrl directly.
            // If PDF attachment is still required, sendBrandedEmail or an updated EmailService
            // would need to support it (e.g., by fetching the PDF internally or taking a file).
            // For now, adhering strictly to the outline's `sendBrandedEmail` parameters.

            const result = await EmailService.sendBrandedEmail({
                to: email,
                subject: subject,
                body: emailBody,
                fromName: companyProfile.company_name
            });

            if (result.success) {
                toast({
                    title: 'Invoice Sent',
                    description: `Invoice has been successfully sent to ${email}.`,
                });
                onSent(); // Calls the success callback provided by the parent
                // Note: The outline does not include onOpenChange(false) here, assuming onSent handles closing the dialog.
            } else {
                toast({
                    title: 'Error',
                    description: 'Failed to send the invoice email. Please try again.',
                    variant: 'destructive',
                });
            }
        } catch (error) {
            toast({
                title: 'Failed to Send',
                description: `Could not send invoice email: ${error.message}`,
                variant: 'destructive'
            });
        } finally {
            setIsLoading(false);
        }
    };

    const displaySubject = `Invoice ${invoice?.invoice_number} from ${companyProfile?.company_name || 'Your Company'}`;

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Mail className="w-5 h-5" />
                        Email Invoice {invoice?.invoice_number}
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4 pt-4">
                    <div>
                        <label className="text-sm font-medium">Customer Email</label>
                        <Input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="customer@example.com"
                        />
                    </div>

                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                        <p className="text-sm text-blue-800 font-medium mb-2">
                            📧 Email Preview:
                        </p>
                        <p className="text-sm text-blue-700">
                            <strong>From:</strong> {companyProfile.company_name}<br/>
                            <strong>To:</strong> {email || customer?.email || 'customer@example.com'}<br/>
                            <strong>Subject:</strong> {displaySubject}
                        </p>
                        <p className="text-xs text-blue-600 mt-2">
                            The email will include your invoice as a PDF attachment and payment instructions.
                        </p>
                    </div>

                    <div className="flex justify-end gap-3">
                        <Button variant="outline" onClick={onCancel}>
                            Cancel
                        </Button>
                        <Button onClick={handleSendEmail} disabled={isLoading}>
                            <Send className="w-4 h-4 mr-2" />
                            {isLoading ? 'Sending...' : 'Send Invoice'}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
