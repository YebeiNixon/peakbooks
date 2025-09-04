
import { Account } from '@/api/entities';
import { Transaction } from '@/api/entities';
import AuditLogger from '../utils/AuditLogger';

/**
 * Account Balance Service - Maintains real-time account balances
 * Ensures Balance Sheet integrity and IFRS compliance
 */
class AccountBalanceService {
    
    /**
     * Initialize default Chart of Accounts with proper IFRS structure
     * This is called during onboarding or when setting up a new company
     */
    static async initializeChartOfAccounts(userEmail) {
        try {
            const defaultAccounts = [
                // ASSETS (1000-1999)
                { account_code: '1000', account_name: 'Cash and Cash Equivalents', account_type: 'asset', account_subtype: 'current_asset', normal_balance: 'debit', balance: 0 },
                { account_code: '1100', account_name: 'Petty Cash', account_type: 'asset', account_subtype: 'current_asset', normal_balance: 'debit', balance: 0, parent_account: '1000' },
                { account_code: '1110', account_name: 'Bank - Main Account', account_type: 'asset', account_subtype: 'current_asset', normal_balance: 'debit', balance: 0, parent_account: '1000' },
                { account_code: '1120', account_name: 'M-Pesa Business Account', account_type: 'asset', account_subtype: 'current_asset', normal_balance: 'debit', balance: 0, parent_account: '1000' },
                
                { account_code: '1200', account_name: 'Accounts Receivable', account_type: 'asset', account_subtype: 'current_asset', normal_balance: 'debit', balance: 0 },
                { account_code: '1300', account_name: 'Inventory', account_type: 'asset', account_subtype: 'current_asset', normal_balance: 'debit', balance: 0 },
                { account_code: '1400', account_name: 'Prepaid Expenses', account_type: 'asset', account_subtype: 'current_asset', normal_balance: 'debit', balance: 0 },
                
                { account_code: '1500', account_name: 'Property, Plant & Equipment', account_type: 'asset', account_subtype: 'non_current_asset', normal_balance: 'debit', balance: 0 },
                { account_code: '1510', account_name: 'Office Equipment', account_type: 'asset', account_subtype: 'non_current_asset', normal_balance: 'debit', balance: 0, parent_account: '1500' },
                { account_code: '1520', account_name: 'Computer Equipment', account_type: 'asset', account_subtype: 'non_current_asset', normal_balance: 'debit', balance: 0, parent_account: '1500' },
                { account_code: '1590', account_name: 'Accumulated Depreciation', account_type: 'asset', account_subtype: 'non_current_asset', normal_balance: 'credit', balance: 0, parent_account: '1500' },

                // LIABILITIES (2000-2999)
                { account_code: '2000', account_name: 'Accounts Payable', account_type: 'liability', account_subtype: 'current_liability', normal_balance: 'credit', balance: 0 },
                { account_code: '2100', account_name: 'Accrued Expenses', account_type: 'liability', account_subtype: 'current_liability', normal_balance: 'credit', balance: 0 },
                { account_code: '2150', account_name: 'VAT Output Tax', account_type: 'liability', account_subtype: 'current_liability', normal_balance: 'credit', balance: 0 },
                { account_code: '2160', account_name: 'VAT Input Tax', account_type: 'asset', account_subtype: 'current_asset', normal_balance: 'debit', balance: 0 },
                { account_code: '2200', account_name: 'PAYE Payable', account_type: 'liability', account_subtype: 'current_liability', normal_balance: 'credit', balance: 0 },
                { account_code: '2210', account_name: 'NSSF Payable', account_type: 'liability', account_subtype: 'current_liability', normal_balance: 'credit', balance: 0 },
                { account_code: '2220', account_name: 'NHIF Payable', account_type: 'liability', account_subtype: 'current_liability', normal_balance: 'credit', balance: 0 },
                
                { account_code: '2500', account_name: 'Long-term Loans', account_type: 'liability', account_subtype: 'non_current_liability', normal_balance: 'credit', balance: 0 },

                // EQUITY (3000-3999)
                { account_code: '3000', account_name: 'Share Capital', account_type: 'equity', account_subtype: 'share_capital', normal_balance: 'credit', balance: 0 },
                { account_code: '3100', account_name: 'Retained Earnings', account_type: 'equity', account_subtype: 'retained_earnings', normal_balance: 'credit', balance: 0 },
                { account_code: '3200', account_name: 'Current Year Earnings', account_type: 'equity', account_subtype: 'retained_earnings', normal_balance: 'credit', balance: 0 },

                // REVENUE (4000-4999)
                { account_code: '4000', account_name: 'Sales Revenue', account_type: 'revenue', account_subtype: 'operating_revenue', normal_balance: 'credit', balance: 0 },
                { account_code: '4100', account_name: 'Service Revenue', account_type: 'revenue', account_subtype: 'operating_revenue', normal_balance: 'credit', balance: 0 },
                { account_code: '4900', account_name: 'Other Income', account_type: 'revenue', account_subtype: 'other_income', normal_balance: 'credit', balance: 0 },

                // EXPENSES (5000-6999)
                { account_code: '5000', account_name: 'Cost of Goods Sold', account_type: 'expense', account_subtype: 'cost_of_sales', normal_balance: 'debit', balance: 0 },
                
                { account_code: '6000', account_name: 'Operating Expenses', account_type: 'expense', account_subtype: 'operating_expenses', normal_balance: 'debit', balance: 0 },
                { account_code: '6100', account_name: 'Rent Expense', account_type: 'expense', account_subtype: 'operating_expenses', normal_balance: 'debit', balance: 0, parent_account: '6000' },
                { account_code: '6200', account_name: 'Utilities Expense', account_type: 'expense', account_subtype: 'operating_expenses', normal_balance: 'debit', balance: 0, parent_account: '6000' },
                { account_code: '6300', account_name: 'Office Supplies', account_type: 'expense', account_subtype: 'operating_expenses', normal_balance: 'debit', balance: 0, parent_account: '6000' },
                { account_code: '6400', account_name: 'Transport & Travel', account_type: 'expense', account_subtype: 'operating_expenses', normal_balance: 'debit', balance: 0, parent_account: '6000' },
                { account_code: '6500', account_name: 'Marketing & Advertising', account_type: 'expense', account_subtype: 'operating_expenses', normal_balance: 'debit', balance: 0, parent_account: '6000' },
                { account_code: '6600', account_name: 'Professional Services', account_type: 'expense', account_subtype: 'operating_expenses', normal_balance: 'debit', balance: 0, parent_account: '6000' },
                { account_code: '6700', account_name: 'Insurance Expense', account_type: 'expense', account_subtype: 'operating_expenses', normal_balance: 'debit', balance: 0, parent_account: '6000' },
                { account_code: '6800', account_name: 'Depreciation Expense', account_type: 'expense', account_subtype: 'operating_expenses', normal_balance: 'debit', balance: 0, parent_account: '6000' },
                { account_code: '6900', account_name: 'Bank Charges', account_type: 'expense', account_subtype: 'finance_costs', normal_balance: 'debit', balance: 0 },
            ];

            // Create all accounts
            for (const accountData of defaultAccounts) {
                try {
                    await Account.create({
                        ...accountData,
                        created_by: userEmail,
                        is_active: true
                    });
                } catch (error) {
                    // Account might already exist, continue
                    console.warn(`Account ${accountData.account_code} might already exist:`, error);
                }
            }

            await AuditLogger.log('create', 'ChartOfAccounts', null, 'Default Chart', {
                description: 'Initialized default IFRS-compliant Chart of Accounts',
                account_count: defaultAccounts.length
            });

            return { success: true, message: 'Chart of Accounts initialized successfully' };

        } catch (error) {
            console.error('Error initializing Chart of Accounts:', error);
            await AuditLogger.log('error', 'ChartOfAccounts', null, 'Default Chart', {
                description: `Failed to initialize Chart of Accounts: ${error.message}`,
                severity: 'high'
            });
            throw error;
        }
    }

    /**
     * Update account balances when a transaction is posted
     * This maintains real-time balance integrity
     */
    static async updateAccountBalances(transaction, userEmail) {
        try {
            if (!transaction.journal_entries || transaction.journal_entries.length === 0) {
                throw new Error('Transaction has no journal entries');
            }

            const balanceUpdates = [];

            // Process each journal entry
            for (const entry of transaction.journal_entries) {
                const account = await this.getOrCreateAccount(entry.account_code, entry.account_name, userEmail);
                
                let balanceChange = 0;
                
                // Calculate balance change based on normal balance of account
                if (account.normal_balance === 'debit') {
                    balanceChange = (entry.debit_amount || 0) - (entry.credit_amount || 0);
                } else {
                    balanceChange = (entry.credit_amount || 0) - (entry.debit_amount || 0);
                }

                const newBalance = (account.balance || 0) + balanceChange;

                // Update account balance
                await Account.update(account.id, { balance: newBalance });
                
                balanceUpdates.push({
                    account_code: account.account_code,
                    account_name: account.account_name,
                    old_balance: account.balance || 0,
                    new_balance: newBalance,
                    change: balanceChange
                });
            }

            await AuditLogger.log('update', 'AccountBalances', transaction.id, transaction.reference_number, {
                description: `Updated account balances for transaction ${transaction.reference_number}`,
                balance_updates: balanceUpdates
            });

            return { success: true, balance_updates: balanceUpdates };

        } catch (error) {
            console.error('Error updating account balances:', error);
            await AuditLogger.log('error', 'AccountBalances', transaction.id, transaction.reference_number, {
                description: `Failed to update account balances: ${error.message}`,
                severity: 'high'
            });
            throw error;
        }
    }

    /**
     * Get existing account or create if it doesn't exist
     */
    static async getOrCreateAccount(accountCode, accountName, userEmail) {
        try {
            // Try to find existing account
            const existingAccounts = await Account.filter({ 
                account_code: accountCode,
                created_by: userEmail 
            });

            if (existingAccounts.length > 0) {
                return existingAccounts[0];
            }

            // Create new account if it doesn't exist
            // Determine account type and normal balance based on account code
            let accountType, accountSubtype, normalBalance;

            if (accountCode.startsWith('1')) {
                accountType = 'asset';
                accountSubtype = parseInt(accountCode) < 1500 ? 'current_asset' : 'non_current_asset';
                normalBalance = accountCode === '1590' ? 'credit' : 'debit'; // Accumulated Depreciation is credit
            } else if (accountCode.startsWith('2')) {
                accountType = 'liability';
                accountSubtype = parseInt(accountCode) < 2500 ? 'current_liability' : 'non_current_liability';
                normalBalance = 'credit';
            } else if (accountCode.startsWith('3')) {
                accountType = 'equity';
                accountSubtype = accountCode === '3000' ? 'share_capital' : 'retained_earnings';
                normalBalance = 'credit';
            } else if (accountCode.startsWith('4')) {
                accountType = 'revenue';
                accountSubtype = accountCode === '4900' ? 'other_income' : 'operating_revenue';
                normalBalance = 'credit';
            } else if (accountCode.startsWith('5') || accountCode.startsWith('6')) {
                accountType = 'expense';
                accountSubtype = accountCode.startsWith('5') ? 'cost_of_sales' : 'operating_expenses';
                normalBalance = 'debit';
            } else {
                // Default fallback
                accountType = 'expense';
                accountSubtype = 'operating_expenses';
                normalBalance = 'debit';
            }

            const newAccount = await Account.create({
                account_code: accountCode,
                account_name: accountName,
                account_type: accountType,
                account_subtype: accountSubtype,
                normal_balance: normalBalance,
                balance: 0,
                currency: 'KES',
                is_active: true,
                created_by: userEmail
            });

            return newAccount;

        } catch (error) {
            console.error(`Error getting/creating account ${accountCode}:`, error);
            throw error;
        }
    }

    /**
     * Calculates and returns all account balances as of a specific date.
     * This version works with data that's already been loaded (no additional API calls)
     */
    static getAccountBalancesFromData(accounts, transactions, asOfDate = new Date()) {
        if (!accounts || accounts.length === 0) return [];

        const balanceMap = new Map();
        accounts.forEach(acc => {
            balanceMap.set(acc.account_code, {
                ...acc,
                balance: 0 // Start with a fresh balance
            });
        });

        // Ensure asOfDate is a Date object for comparison and strip time for comparison
        const effectiveAsOfDate = new Date(asOfDate.getFullYear(), asOfDate.getMonth(), asOfDate.getDate());

        // Filter transactions up to the asOfDate
        const transactionsUpToDate = transactions.filter(t => {
            // Parse transaction_date string into a Date object, ignoring time part for consistent comparison
            const [year, month, day] = t.transaction_date.split('-').map(Number);
            const transactionDate = new Date(year, month - 1, day); // Month is 0-indexed

            return transactionDate <= effectiveAsOfDate;
        });

        for (const transaction of transactionsUpToDate) {
            if (!transaction.journal_entries) continue;
            
            for (const entry of transaction.journal_entries) {
                if (balanceMap.has(entry.account_code)) {
                    const accountData = balanceMap.get(entry.account_code);
                    const debitAmount = parseFloat(entry.debit_amount) || 0;
                    const creditAmount = parseFloat(entry.credit_amount) || 0;
                    
                    // Apply the accounting equation based on normal balance
                    if (accountData.normal_balance === 'debit') {
                        // Asset, Expense accounts: Debits increase, Credits decrease
                        accountData.balance += (debitAmount - creditAmount);
                    } else {
                        // Liability, Equity, Revenue accounts: Credits increase, Debits decrease
                        accountData.balance += (creditAmount - debitAmount);
                    }
                }
            }
        }
        
        // Return as an array, not necessarily sorted as per the outline.
        return Array.from(balanceMap.values());
    }

    /**
     * DEPRECATED: Use getAccountBalancesFromData instead
     * This method made API calls and caused network errors
     */
    static async getAccountBalances(userEmail, asOfDate = new Date()) {
        console.warn('getAccountBalances is deprecated. Use getAccountBalancesFromData with pre-loaded data instead.');
        throw new Error('AccountBalanceService.getAccountBalances is deprecated. Use getAccountBalancesFromData with pre-loaded data instead.');
    }

    /**
     * Verify that the balance sheet balances (Assets = Liabilities + Equity)
     * Works with pre-loaded data to avoid API calls
     */
    static verifyBalanceSheetIntegrityFromData(accounts, transactions, asOfDate = new Date()) {
        const balances = this.getAccountBalancesFromData(accounts, transactions, asOfDate);
        
        let totalAssets = 0;
        let totalLiabilities = 0;
        let totalEquity = 0;

        balances.forEach(account => {
            switch (account.account_type) {
                case 'asset':
                    totalAssets += account.balance;
                    break;
                case 'liability':
                    totalLiabilities += account.balance;
                    break;
                case 'equity':
                    totalEquity += account.balance;
                    break;
            }
        });

        const totalLiabilitiesAndEquity = totalLiabilities + totalEquity;
        const difference = Math.abs(totalAssets - totalLiabilitiesAndEquity);
        const isBalanced = difference < 0.01; // Allow for small rounding differences

        return {
            is_balanced: isBalanced,
            total_assets: Math.round(totalAssets * 100) / 100, // Round to 2 decimal places
            total_liabilities: Math.round(totalLiabilities * 100) / 100, // Round to 2 decimal places
            total_equity: Math.round(totalEquity * 100) / 100, // Round to 2 decimal places
            total_liabilities_and_equity: Math.round(totalLiabilitiesAndEquity * 100) / 100, // Round to 2 decimal places
            difference: Math.round(difference * 100) / 100 // Round to 2 decimal places
        };
    }

    /**
     * DEPRECATED: Use verifyBalanceSheetIntegrityFromData instead
     */
    static async verifyBalanceSheetIntegrity(userEmail, asOfDate = new Date()) {
        console.warn('verifyBalanceSheetIntegrity is deprecated. Use verifyBalanceSheetIntegrityFromData instead.');
        throw new Error('AccountBalanceService.verifyBalanceSheetIntegrity is deprecated. Use verifyBalanceSheetIntegrityFromData with pre-loaded data instead.');
    }
}

export default AccountBalanceService;
