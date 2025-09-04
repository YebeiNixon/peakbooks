import { User } from '@/api/entities';
import { Transaction } from '@/api/entities';
import { Account } from '@/api/entities';

class TransactionService {

    async createJournalTransaction(date, description, entries, type = 'journal_entry', reference = null) {
        try {
            const user = await User.me();
            if (!user?.company_id) {
                throw new Error("User or company information not found.");
            }

            const totalDebits = entries.reduce((sum, entry) => sum + (entry.debit || entry.debit_amount || 0), 0);
            const totalCredits = entries.reduce((sum, entry) => sum + (entry.credit || entry.credit_amount || 0), 0);

            if (Math.abs(totalDebits - totalCredits) > 0.01) {
                throw new Error("Journal entries are not balanced.");
            }

            const transactionData = {
                company_id: user.company_id,
                branch_id: null, // This can be enhanced later to support branches
                transaction_date: date,
                description: description,
                total_amount: totalDebits,
                transaction_type: type,
                reference_number: reference,
                journal_entries: entries.map(e => ({
                    account_code: e.account_code,
                    account_name: e.account_name,
                    debit_amount: e.debit || e.debit_amount || 0,
                    credit_amount: e.credit || e.credit_amount || 0,
                    description: e.description
                }))
            };

            const newTransaction = await Transaction.create(transactionData);

            // CRITICAL: Update account balances after creating the transaction
            for (const entry of entries) {
                await this.updateAccountBalance(user.company_id, entry.account_code, (entry.debit || entry.debit_amount || 0), (entry.credit || entry.credit_amount || 0));
            }

            console.log('Transaction created and balances updated:', newTransaction.id);
            return newTransaction;

        } catch (error) {
            console.error(`Failed to create journal transaction: ${error.message}`);
            throw error;
        }
    }

    async updateAccountBalance(companyId, accountCode, debit, credit) {
        const accounts = await Account.filter({ company_id: companyId, account_code: accountCode });
        if (accounts.length === 0) {
            console.warn(`Account with code ${accountCode} not found for balance update.`);
            return;
        }
        const account = accounts[0];
        const balanceChange = debit - credit;

        // Determine how the balance should change based on account type
        let newBalance = account.balance || 0;
        if (['asset', 'expense'].includes(account.account_type)) {
            newBalance += balanceChange;
        } else { // liability, equity, revenue
            newBalance -= balanceChange;
        }
        
        await Account.update(account.id, { balance: newBalance });
    }
}

export default new TransactionService();