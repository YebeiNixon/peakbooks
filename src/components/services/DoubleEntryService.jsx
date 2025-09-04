import { Transaction } from '@/api/entities';

class DoubleEntryService {

    /**
     * Records a payment received from a customer.
     * Debits the bank/cash account, credits Accounts Receivable.
     */
    async recordPaymentTransaction(payment) {
        if (!payment || !payment.amount || !payment.customer_name || !payment.company_id || !payment.branch_id || !payment.transaction_date) {
            throw new Error("Missing required payment details for creating a transaction.");
        }

        const journalEntries = [
            // Debit: Bank Account (Asset increases)
            {
                account_code: '1010', // Control Account for Bank/Cash
                account_name: 'Cash at Bank',
                debit_amount: payment.amount,
                credit_amount: 0,
                description: `Payment from ${payment.customer_name}`
            },
            // Credit: Accounts Receivable (Asset decreases)
            {
                account_code: '1200', // Control Account for A/R
                account_name: 'Accounts Receivable',
                debit_amount: 0,
                credit_amount: payment.amount,
                description: `Received from ${payment.customer_name}`
            }
        ];

        const newTransaction = await Transaction.create({
            company_id: payment.company_id,
            branch_id: payment.branch_id,
            transaction_date: payment.transaction_date,
            description: `Payment from ${payment.customer_name}`,
            total_amount: payment.amount,
            transaction_type: 'receipt',
            journal_entries: journalEntries,
            reference_number: payment.reference_number,
            currency: payment.currency || 'KES',
            customer_id: payment.customer_id,
            status: 'posted',
        });

        return newTransaction;
    }

    /**
     * Records an invoice being sent to a customer.
     * Debits Accounts Receivable, credits Sales Revenue.
     */
    async recordInvoiceTransaction(invoice) {
        // ... (implementation for invoice creation)
    }

    /**
     * Records an expense.
     * Debits an expense account, credits Accounts Payable or Bank.
     */
    async recordExpenseTransaction(expense) {
        // ... (implementation for expense creation)
    }
}

export default new DoubleEntryService();