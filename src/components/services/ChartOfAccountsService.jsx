
import { User } from '@/api/entities';
import { Account } from '@/api/entities';
import AuditLogger from '@/components/utils/AuditLogger';

const standardChartOfAccounts = [
    // Assets
    { account_code: '1010', account_name: 'Cash in Hand', account_type: 'asset', normal_balance: 'debit' },
    { account_code: '1020', account_name: 'Bank - KCB', account_type: 'asset', normal_balance: 'debit' },
    { account_code: '1030', account_name: 'M-Pesa Till', account_type: 'asset', normal_balance: 'debit' },
    { account_code: '1200', account_name: 'Accounts Receivable', account_type: 'asset', normal_balance: 'debit' },
    { account_code: '1400', account_name: 'Inventory', account_type: 'asset', normal_balance: 'debit' },
    { account_code: '1500', account_name: 'Prepaid Expenses', account_type: 'asset', normal_balance: 'debit' },
    { account_code: '1600', account_name: 'Fixed Assets - Equipment', account_type: 'asset', normal_balance: 'debit' },
    { account_code: '1610', account_name: 'Accumulated Depreciation - Equipment', account_type: 'asset', normal_balance: 'credit' },

    // Liabilities
    { account_code: '2010', account_name: 'Accounts Payable', account_type: 'liability', normal_balance: 'credit' },
    { account_code: '2100', account_name: 'VAT Payable (Output VAT)', account_type: 'liability', normal_balance: 'credit' },
    { account_code: '2110', account_name: 'VAT Receivable (Input VAT)', account_type: 'asset', normal_balance: 'debit' },
    { account_code: '2200', account_name: 'PAYE Payable', account_type: 'liability', normal_balance: 'credit' },
    { account_code: '2210', account_name: 'NHIF Payable', account_type: 'liability', normal_balance: 'credit' },
    { account_code: '2220', account_name: 'NSSF Payable', account_type: 'liability', normal_balance: 'credit' },
    { account_code: '2230', account_name: 'Housing Levy Payable', account_type: 'liability', normal_balance: 'credit' },
    { account_code: '2500', account_name: 'Short-Term Loan', account_type: 'liability', normal_balance: 'credit' },

    // Equity
    { account_code: '3010', account_name: "Owner's Contribution", account_type: 'equity', normal_balance: 'credit' },
    { account_code: '3020', account_name: "Owner's Drawings", account_type: 'equity', normal_balance: 'debit' },
    { account_code: '3100', account_name: 'Retained Earnings', account_type: 'equity', normal_balance: 'credit' },

    // Revenue
    { account_code: '4010', account_name: 'Sales Revenue', account_type: 'revenue', normal_balance: 'credit' },
    { account_code: '4020', account_name: 'Service Revenue', account_type: 'revenue', normal_balance: 'credit' },
    { account_code: '4500', account_name: 'Other Income', account_type: 'revenue', normal_balance: 'credit' },

    // Expenses (Cost of Goods Sold)
    { account_code: '5010', account_name: 'Cost of Goods Sold', account_type: 'expense', normal_balance: 'debit' },
    
    // Expenses (Operating Expenses)
    { account_code: '6010', account_name: 'Salaries and Wages', account_type: 'expense', normal_balance: 'debit' },
    { account_code: '6050', account_name: 'Rent Expense', account_type: 'expense', normal_balance: 'debit' },
    { account_code: '6100', account_name: 'Utilities', account_type: 'expense', normal_balance: 'debit' },
    { account_code: '6150', account_name: 'Office Supplies', account_type: 'expense', normal_balance: 'debit' },
    { account_code: '6200', account_name: 'Marketing and Advertising', account_type: 'expense', normal_balance: 'debit' },
    { account_code: '6250', account_name: 'Bank Charges', account_type: 'expense', normal_balance: 'debit' },
    { account_code: '6300', account_name: 'Repairs and Maintenance', account_type: 'expense', normal_balance: 'debit' },
    { account_code: '6350', account_name: 'Depreciation Expense', account_type: 'expense', normal_balance: 'debit' },
    { account_code: '6400', account_name: 'Insurance Expense', account_type: 'expense', normal_balance: 'debit' },
    { account_code: '6900', account_name: 'Miscellaneous Expense', account_type: 'expense', normal_balance: 'debit' },
];

class ChartOfAccountsService {
  async needsInitialization() {
    try {
        const user = await User.me();
        if (!user || !user.company_id) {
            // Cannot determine, so assume not needed or another check will fail
            return false;
        }

        // Check if any accounts exist for the user's company
        const accounts = await Account.filter({ company_id: user.company_id }, '-created_date', 1);
        return accounts.length === 0;

    } catch (error) {
        console.error("Error checking if CoA needs initialization:", error);
        // In case of error, assume it's initialized to avoid blocking the user
        return false;
    }
  }

  async initializeChartOfAccounts() {
    const user = await User.me();
    if (!user || !user.company_id) {
        throw new Error("User or company information not found.");
    }

    const existingAccounts = await Account.filter({ company_id: user.company_id });
    if (existingAccounts.length > 0) {
        return { success: true, message: "Chart of Accounts already initialized.", accounts: existingAccounts };
    }

    const accountsToCreate = standardChartOfAccounts.map(acc => ({
      ...acc,
      company_id: user.company_id,
      balance: 0, // Initialize balance to 0 for new accounts
    }));

    try {
        const createdAccounts = await Account.bulkCreate(accountsToCreate);
        await AuditLogger.log('initialize', {
            entity: 'ChartOfAccounts',
            entityName: 'Standard Kenyan CoA',
            description: `Initialized chart of accounts with ${createdAccounts.length} accounts.`,
            company_id: user.company_id // Added company_id to audit log for context
        });
        return { success: true, message: "Chart of Accounts initialized successfully", accounts: createdAccounts };
    } catch (error) {
        console.error("Failed to bulk create accounts:", error);
        throw new Error("Could not initialize the chart of accounts.");
    }
  }
}

export default new ChartOfAccountsService();
