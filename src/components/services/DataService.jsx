
import { User } from '@/api/entities';
import { Invoice } from '@/api/entities';
import { Expense } from '@/api/entities';
import { Transaction } from '@/api/entities';
import { Customer } from '@/api/entities';
import { CompanyProfile } from '@/api/entities';
import { Account } from '@/api/entities';
import { BusinessGoal } from '@/api/entities';
import { Item } from '@/api/entities';
import { RecurringInvoice } from '@/api/entities';
import { CreditNote } from '@/api/entities';
import { Supplier } from '@/api/entities';
import { PurchaseOrder } from '@/api/entities';
import { BankAccount } from '@/api/entities';
import { Quotation } from '@/api/entities';
import { Branch } from '@/api/entities';
import { Employee } from '@/api/entities';
import { PayrollRun } from '@/api/entities';
import RequestManager from '../utils/RequestManager';

class DataService {
  async getUserContext() {
    const user = await User.me();
    if (!user?.email) {
      throw new Error('User authentication failed. Please log in again.');
    }
    return { user, companyFilter: { company_id: user.company_id } };
  }

  async fetchEntity(fetchFn, entityName) {
    try {
      const data = await fetchFn();
      console.log(`Successfully fetched ${data.length} records for ${entityName}`);
      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error(`Data fetch failed for ${entityName}:`, error);
      return []; // Guarantees an empty array on failure
    }
  }

  async loadDashboardData() {
    try {
        const { user, companyFilter } = await this.getUserContext();
        if (!user.company_id) {
            return { success: false, message: 'User company information not found' };
        }

        console.log('Loading dashboard data with throttling...');

        // Load critical data first (sequential to avoid rate limits)
        const companyProfiles = await RequestManager.makeRequest(
            'CompanyProfiles',
            () => this.fetchEntity(() => CompanyProfile.filter({ created_by: user.email }), 'CompanyProfiles'),
            `company_profiles_${user.email}`
        );

        const branches = await RequestManager.makeRequest(
            'Branches',
            () => this.fetchEntity(() => Branch.filter(companyFilter), 'Branches'),
            `branches_${user.company_id}`
        );

        // Load financial data with delays
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const [invoices, expenses] = await Promise.all([
            RequestManager.makeRequest(
                'Invoices',
                () => this.fetchEntity(() => Invoice.filter(companyFilter), 'Invoices'),
                `invoices_${user.company_id}`
            ),
            RequestManager.makeRequest(
                'Expenses',
                () => this.fetchEntity(() => Expense.filter(companyFilter), 'Expenses'),
                `expenses_${user.company_id}`
            )
        ]);

        // Load supporting data with more delays
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const [transactions, customers] = await Promise.all([
            RequestManager.makeRequest(
                'Transactions',
                () => this.fetchEntity(() => Transaction.filter(companyFilter), 'Transactions'),
                `transactions_${user.company_id}`
            ),
            RequestManager.makeRequest(
                'Customers',
                () => this.fetchEntity(() => Customer.filter(companyFilter), 'Customers'),
                `customers_${user.company_id}`
            )
        ]);

        // Load remaining data
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const [items, suppliers] = await Promise.all([
            RequestManager.makeRequest(
                'Items',
                () => this.fetchEntity(() => Item.filter(companyFilter), 'Items'),
                `items_${user.company_id}`
            ),
            RequestManager.makeRequest(
                'Suppliers',
                () => this.fetchEntity(() => Supplier.filter(companyFilter), 'Suppliers'),
                `suppliers_${user.company_id}`
            )
        ]);

        console.log('Dashboard data loaded successfully');

        return {
            success: true,
            user,
            companyProfile: companyProfiles[0] || null,
            invoices, 
            expenses, 
            transactions, 
            customers, 
            branches, 
            items, 
            suppliers
        };
    } catch (error) {
        console.error('CRITICAL: Error in loadDashboardData:', error);
        return { success: false, message: error.message };
    }
  }

  async loadInvoicingData() {
    try {
        const { user, companyFilter } = await this.getUserContext();
        if (!user.company_id) {
            return { success: false, error: { message: 'User company information not found' } };
        }

        console.log('Loading invoicing data with rate limit protection...');

        // Load core invoicing data sequentially to avoid rate limits
        const [invoices, customers, companyProfiles] = await Promise.all([
            RequestManager.makeRequest(
                'Invoices',
                () => this.fetchEntity(() => Invoice.filter(companyFilter), 'Invoices'),
                `invoices_${user.company_id}`
            ),
            RequestManager.makeRequest(
                'Customers', 
                () => this.fetchEntity(() => Customer.filter(companyFilter), 'Customers'),
                `customers_${user.company_id}`
            ),
            RequestManager.makeRequest(
                'CompanyProfiles',
                () => this.fetchEntity(() => CompanyProfile.filter({ created_by: user.email }), 'CompanyProfiles'),
                `company_profiles_${user.email}`
            )
        ]);

        // Short delay before loading remaining data
        await new Promise(resolve => setTimeout(resolve, 800));

        const [items, transactions, quotations] = await Promise.all([
            RequestManager.makeRequest(
                'Items',
                () => this.fetchEntity(() => Item.filter(companyFilter), 'Items'),
                `items_${user.company_id}`
            ),
            RequestManager.makeRequest(
                'Transactions',
                () => this.fetchEntity(() => Transaction.filter(companyFilter), 'Transactions'),
                `transactions_${user.company_id}`
            ),
            RequestManager.makeRequest(
                'Quotations',
                () => this.fetchEntity(() => Quotation.filter(companyFilter), 'Quotations'),
                `quotations_${user.company_id}`
            )
        ]);

        // Load non-critical data with longer delay
        await new Promise(resolve => setTimeout(resolve, 800));

        const [recurringInvoices, creditNotes, bankAccounts] = await Promise.all([
            RequestManager.makeRequest(
                'RecurringInvoices',
                () => this.fetchEntity(() => RecurringInvoice.filter(companyFilter), 'RecurringInvoices'),
                `recurring_invoices_${user.company_id}`
            ),
            RequestManager.makeRequest(
                'CreditNotes',
                () => this.fetchEntity(() => CreditNote.filter(companyFilter), 'CreditNotes'),
                `credit_notes_${user.company_id}`
            ),
            RequestManager.makeRequest(
                'BankAccounts',
                () => this.fetchEntity(() => BankAccount.filter(companyFilter), 'BankAccounts'),
                `bank_accounts_${user.company_id}`
            )
        ]);

        console.log('Invoicing data loaded successfully');

        return {
            success: true,
            user,
            companyProfile: companyProfiles[0] || null,
            invoices, 
            customers, 
            items, 
            recurringInvoices, 
            creditNotes, 
            transactions, 
            quotations, 
            bankAccounts
        };
    } catch (error) {
        console.error('CRITICAL: Error in loadInvoicingData:', error);
        return { success: false, error: { message: error.message } };
    }
  }
  
  async loadExpensePageData() {
    try {
        const { user, companyFilter } = await this.getUserContext();
        if (!user.company_id) {
            return { success: false, error: { message: 'User company information not found' } };
        }
        
        console.log('Loading expense page data with throttling...');

        const [
            expenses,
            suppliers,
            items,
            purchaseOrders
        ] = await Promise.all([
            RequestManager.makeRequest(
                'Expenses',
                () => this.fetchEntity(() => Expense.filter(companyFilter), 'Expenses'),
                `expenses_${user.company_id}`
            ),
            RequestManager.makeRequest(
                'Suppliers',
                () => this.fetchEntity(() => Supplier.filter(companyFilter), 'Suppliers'),
                `suppliers_${user.company_id}`
            ),
            RequestManager.makeRequest(
                'Items',
                () => this.fetchEntity(() => Item.filter(companyFilter), 'Items'),
                `items_${user.company_id}`
            ),
            RequestManager.makeRequest(
                'PurchaseOrders',
                () => this.fetchEntity(() => PurchaseOrder.filter(companyFilter), 'PurchaseOrders'),
                `purchase_orders_${user.company_id}`
            ),
        ]);

        console.log('Expense page data loaded successfully.');

        return {
            success: true,
            expenses,
            suppliers,
            items,
            purchaseOrders
        };
    } catch (error) {
        console.error('CRITICAL: Error in loadExpensePageData:', error);
        return { success: false, error: { message: error.message } };
    }
  }

  async loadTransactionData() {
    try {
        const { user, companyFilter } = await this.getUserContext();
        if (!user.company_id) {
            return { success: false, error: { message: 'User company information not found' } };
        }

        console.log('Loading transaction data with throttling...');

        const [
            transactions,
            accounts
        ] = await Promise.all([
            RequestManager.makeRequest(
                'Transactions',
                () => this.fetchEntity(() => Transaction.filter(companyFilter), 'Transactions'),
                `transactions_${user.company_id}`
            ),
            RequestManager.makeRequest(
                'Accounts',
                () => this.fetchEntity(() => Account.filter(companyFilter), 'Accounts'),
                `accounts_${user.company_id}`
            ),
        ]);

        console.log('Transaction data loaded successfully.');

        return {
            success: true,
            transactions,
            accounts
        };
    } catch (error) {
        console.error('CRITICAL: Error in loadTransactionData:', error);
        return { success: false, error: { message: error.message } };
    }
  }

  async loadInventoryData() {
    try {
        const { user, companyFilter } = await this.getUserContext();
        if (!user.company_id) {
            return { success: false, error: { message: 'User company information not found' } };
        }

        console.log('Loading inventory data with throttling...');

        const [
            items,
            suppliers
        ] = await Promise.all([
            RequestManager.makeRequest(
                'Items',
                () => this.fetchEntity(() => Item.filter(companyFilter), 'Items'),
                `items_${user.company_id}`
            ),
            RequestManager.makeRequest(
                'Suppliers',
                () => this.fetchEntity(() => Supplier.filter(companyFilter), 'Suppliers'),
                `suppliers_${user.company_id}`
            ),
        ]);

        console.log('Inventory data loaded successfully.');

        return {
            success: true,
            items,
            suppliers
        };
    } catch (error) {
        console.error('CRITICAL: Error in loadInventoryData:', error);
        return { success: false, error: { message: error.message } };
    }
  }

  async loadPayrollData() {
    try {
        const { user, companyFilter } = await this.getUserContext();
        if (!user.company_id) {
            return { success: false, error: { message: 'User company information not found' } };
        }

        console.log('Loading payroll data with throttling...');

        const [
            employees,
            payrollRuns
        ] = await Promise.all([
            RequestManager.makeRequest(
                'Employees',
                () => this.fetchEntity(() => Employee.filter(companyFilter), 'Employees'),
                `employees_${user.company_id}`
            ),
            RequestManager.makeRequest(
                'PayrollRuns',
                () => this.fetchEntity(() => PayrollRun.filter(companyFilter), 'PayrollRuns'),
                `payroll_runs_${user.company_id}`
            ),
        ]);

        console.log('Payroll data loaded successfully.');

        return {
            success: true,
            employees,
            payrollRuns
        };
    } catch (error) {
        console.error('CRITICAL: Error in loadPayrollData:', error);
        return { success: false, error: { message: error.message } };
    }
  }

  async loadReportsData() {
    try {
        const { user, companyFilter } = await this.getUserContext();
        if (!user.company_id) {
            return { success: false, message: 'User company information not found' };
        }

        console.log('Loading reports data...');

        // Load all necessary data for reports
        const [
            invoices,
            expenses, 
            customers,
            suppliers,
            items,
            transactions,
            accounts
        ] = await Promise.all([
            RequestManager.makeRequest(
                'Invoices',
                () => this.fetchEntity(() => Invoice.filter(companyFilter), 'Invoices'),
                `invoices_${user.company_id}`
            ),
            RequestManager.makeRequest(
                'Expenses',
                () => this.fetchEntity(() => Expense.filter(companyFilter), 'Expenses'),
                `expenses_${user.company_id}`
            ),
            RequestManager.makeRequest(
                'Customers',
                () => this.fetchEntity(() => Customer.filter(companyFilter), 'Customers'),
                `customers_${user.company_id}`
            ),
            RequestManager.makeRequest(
                'Suppliers',
                () => this.fetchEntity(() => Supplier.filter(companyFilter), 'Suppliers'),
                `suppliers_${user.company_id}`
            ),
            RequestManager.makeRequest(
                'Items',
                () => this.fetchEntity(() => Item.filter(companyFilter), 'Items'),
                `items_${user.company_id}`
            ),
            RequestManager.makeRequest(
                'Transactions',
                () => this.fetchEntity(() => Transaction.filter(companyFilter), 'Transactions'),
                `transactions_${user.company_id}`
            ),
            RequestManager.makeRequest(
                'Accounts',
                () => this.fetchEntity(() => Account.filter(companyFilter), 'Accounts'),
                `accounts_${user.company_id}`
            )
        ]);

        console.log('Reports data loaded successfully');

        return {
            success: true,
            invoices,
            expenses,
            customers,
            suppliers,
            items,
            transactions,
            accounts
        };
    } catch (error) {
        console.error('Error in loadReportsData:', error);
        return { success: false, message: error.message };
    }
  }

  // Helper method for receivables calculation  
  getReceivablesData(invoices = []) { 
    const total = invoices
      .filter(inv => inv.status !== 'paid' && inv.status !== 'cancelled' && inv.status !== 'draft')
      .reduce((sum, inv) => sum + (parseFloat(inv.balance_due || inv.total_amount) || 0), 0);
    
    const overdue = invoices
      .filter(inv => {
        if (inv.status === 'paid' || inv.status === 'cancelled' || inv.status === 'draft') return false;
        const dueDate = new Date(inv.due_date);
        return dueDate < new Date();
      })
      .reduce((sum, inv) => sum + (parseFloat(inv.balance_due || inv.total_amount) || 0), 0);
    
    const current = total - overdue;
    
    return { total: Math.round(total), overdue: Math.round(overdue), current: Math.round(current) };
  }

  // Helper method to clear cache when data changes
  clearCache(entityType = null) {
    RequestManager.clearCache(entityType);
  }
}

export default new DataService();
