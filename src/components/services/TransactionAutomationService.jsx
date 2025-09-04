import { Transaction } from '@/api/entities';
import { Invoice } from '@/api/entities';
import { Item } from '@/api/entities';
import { Customer } from '@/api/entities';
import AuditLogger from '../utils/AuditLogger';

class TransactionAutomationService {
    constructor() {
        this.toast = null;
    }

    setToast(toast) {
        this.toast = toast;
    }

    async onInvoiceCreated(invoice) {
        // Implementation for invoice creation automation
        try {
            // Create the Sales Transaction (Journal Entry)
            const salesTransaction = await Transaction.create({
                company_id: invoice.company_id,
                transaction_date: invoice.invoice_date,
                description: `Sale - Invoice #${invoice.invoice_number}`,
                total_amount: invoice.total_amount,
                transaction_type: 'sale',
                reference_number: invoice.invoice_number,
                currency: invoice.currency,
                status: 'posted',
                customer_id: invoice.customer_id,
                invoice_id: invoice.id,
                journal_entries: [
                    {
                        account_code: '1200', // Accounts Receivable
                        account_name: 'Accounts Receivable',
                        debit_amount: invoice.total_amount,
                        credit_amount: 0,
                        description: `Invoice ${invoice.invoice_number} - ${invoice.client_name}`
                    },
                    {
                        account_code: '4000', // Sales Revenue
                        account_name: 'Sales Revenue',
                        debit_amount: 0,
                        credit_amount: invoice.subtotal,
                        description: `Sales revenue for Invoice ${invoice.invoice_number}`
                    },
                    ...(invoice.tax_amount > 0 ? [{
                        account_code: '2300', // VAT Output
                        account_name: 'VAT Output',
                        debit_amount: 0,
                        credit_amount: invoice.tax_amount,
                        description: `VAT for Invoice ${invoice.invoice_number}`
                    }] : [])
                ]
            });

            // Update Customer Balance
            const customer = await Customer.get(invoice.customer_id);
            if (customer) {
                const updatedBalance = (customer.balance || 0) + invoice.total_amount;
                await Customer.update(customer.id, { ...customer, balance: updatedBalance });
            }

            await AuditLogger.logAction('Invoice Created', `Created Invoice #${invoice.invoice_number} for ${invoice.client_name}`, { invoiceId: invoice.id, transactionId: salesTransaction.id });

            return { success: true };

        } catch (error) {
            console.error("Error in onInvoiceCreated:", error);
            if (this.toast) {
                this.toast({
                    title: "Invoice Creation Failed",
                    description: `Could not create accounting entries. Reason: ${error.message}`,
                    variant: "destructive"
                });
            }
            return { success: false, error };
        }
    }

    async onPaymentReceived(invoice, paymentDetails) {
        try {
            // 1. Create the Payment Transaction (Journal Entry)
            const paymentTransaction = await Transaction.create({
                company_id: invoice.company_id,
                transaction_date: paymentDetails.payment_date,
                description: `Payment for Invoice #${invoice.invoice_number}`,
                total_amount: paymentDetails.amount,
                transaction_type: 'receipt',
                reference_number: paymentDetails.reference,
                currency: invoice.currency,
                status: 'posted',
                customer_id: invoice.customer_id,
                invoice_id: invoice.id,
                journal_entries: [
                    {
                        account_code: paymentDetails.deposit_to_account_code, // e.g., '1010' for Bank
                        account_name: 'Bank/Cash',
                        debit_amount: paymentDetails.amount,
                        credit_amount: 0,
                        description: `Cash received for Invoice ${invoice.invoice_number}`
                    },
                    {
                        account_code: '1200', // Accounts Receivable
                        account_name: 'Accounts Receivable',
                        debit_amount: 0,
                        credit_amount: paymentDetails.amount,
                        description: `Payment applied to Invoice ${invoice.invoice_number}`
                    }
                ]
            });

            // 2. Update the Invoice Status and Balance
            const newPaidAmount = (parseFloat(invoice.paid_amount) || 0) + parseFloat(paymentDetails.amount);
            const newBalanceDue = (parseFloat(invoice.balance_due) || 0) - parseFloat(paymentDetails.amount);
            const newStatus = newBalanceDue <= 0 ? 'paid' : 'partially_paid';

            const updatedInvoiceData = {
                ...invoice,
                paid_amount: newPaidAmount,
                balance_due: newBalanceDue,
                status: newStatus,
                payments: [...(invoice.payments || []), {
                    transaction_id: paymentTransaction.id,
                    payment_date: paymentDetails.payment_date,
                    amount: paymentDetails.amount,
                    payment_method: paymentDetails.payment_method
                }]
            };

            await Invoice.update(invoice.id, updatedInvoiceData);

            // 3. Update Customer Balance
            const customer = await Customer.get(invoice.customer_id);
            if (customer) {
                const updatedBalance = (customer.balance || 0) - paymentDetails.amount;
                await Customer.update(customer.id, { ...customer, balance: updatedBalance });
            }
            
            await AuditLogger.logAction('Payment Recorded', `Recorded payment of ${paymentDetails.amount} for Invoice #${invoice.invoice_number}`, { invoiceId: invoice.id, transactionId: paymentTransaction.id });

            return { success: true };

        } catch (error) {
            console.error("Error in onPaymentReceived:", error);
            if (this.toast) {
                this.toast({
                    title: "Payment Recording Failed",
                    description: `Could not record payment. Reason: ${error.message}`,
                    variant: "destructive"
                });
            }
            return { success: false, error };
        }
    }
}

export default new TransactionAutomationService();