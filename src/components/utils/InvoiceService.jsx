import { Invoice } from '@/api/entities';
import { Branch } from '@/api/entities';
import { User } from '@/api/entities';
import { Transaction } from '@/api/entities';
import { Item } from '@/api/entities';
import TransactionAutomationService from '../services/TransactionAutomationService';

class InvoiceService {
    static async ensureBranchId(invoiceData, user = null) {
        if (invoiceData.branch_id) {
            return invoiceData; // Already has branch_id
        }

        try {
            // Get current user if not provided
            if (!user) {
                user = await User.me();
            }

            // Find the user's branch (head office or first available)
            const branches = await Branch.filter({ company_id: user.company_id });
            const headOfficeBranch = branches.find(b => b.is_head_office) || branches[0];

            if (!headOfficeBranch) {
                // Create a default head office branch if none exists
                const defaultBranch = await Branch.create({
                    company_id: user.company_id,
                    branch_name: 'Head Office',
                    branch_code: 'HO001',
                    is_head_office: true,
                    is_active: true
                });
                return { ...invoiceData, branch_id: defaultBranch.id };
            }

            return { ...invoiceData, branch_id: headOfficeBranch.id };
        } catch (error) {
            console.error('Error ensuring branch_id:', error);
            throw new Error('Could not determine branch for invoice. Please contact support.');
        }
    }

    static async updateInvoice(invoiceId, updateData) {
        try {
            const invoiceWithBranch = await this.ensureBranchId(updateData);
            return await Invoice.update(invoiceId, invoiceWithBranch);
        } catch (error) {
            console.error('Error updating invoice:', error);
            throw error;
        }
    }

    static async createInvoice(invoiceData) {
        try {
            const invoiceWithBranch = await this.ensureBranchId(invoiceData);
            return await Invoice.create(invoiceWithBranch);
        } catch (error) {
            console.error('Error creating invoice:', error);
            throw error;
        }
    }

    /**
     * Send an invoice - updates status and creates accounting entries
     */
    static async sendInvoice(invoice) {
        try {
            // Update invoice status to 'sent'
            const updatedInvoiceData = {
                ...invoice,
                status: 'sent'
            };

            const updatedInvoice = await this.updateInvoice(invoice.id, updatedInvoiceData);

            // Create sales transaction for accounting
            await this.createSalesTransaction(updatedInvoice);

            // Update inventory levels for trackable items
            if (updatedInvoice.line_items) {
                for (const lineItem of updatedInvoice.line_items) {
                    if (lineItem.item_id) {
                        try {
                            const item = await Item.get(lineItem.item_id);
                            // Only reduce stock for trackable inventory items
                            if (item && item.item_type === 'inventory' && item.is_trackable) {
                                const newStock = (item.current_stock || 0) - lineItem.quantity;
                                await Item.update(lineItem.item_id, {
                                    current_stock: Math.max(0, newStock)
                                });
                            }
                        } catch (error) {
                            console.warn(`Could not update inventory for item ${lineItem.item_id}:`, error);
                        }
                    }
                }
            }

            return updatedInvoice;
        } catch (error) {
            console.error('Error sending invoice:', error);
            throw error;
        }
    }

    /**
     * Create sales transaction for sent invoice
     */
    static async createSalesTransaction(invoice) {
        try {
            const user = await User.me();
            const branches = await Branch.filter({ company_id: user.company_id });
            const headOfficeBranch = branches.find(b => b.is_head_office) || branches[0];

            if (!headOfficeBranch) {
                throw new Error('No branch found for creating transaction');
            }

            const journalEntries = [];
            const invoiceNumber = invoice.invoice_number || 'Unknown';
            const clientName = invoice.client_name || 'Customer';

            // Debit: Accounts Receivable
            journalEntries.push({
                account_code: "1200",
                account_name: "Accounts Receivable",
                debit_amount: invoice.total_amount,
                credit_amount: 0,
                description: `Sale to ${clientName} - Invoice ${invoiceNumber}`
            });

            // Credit: Sales Revenue
            const salesAmount = invoice.subtotal || (invoice.total_amount - (invoice.tax_amount || 0));
            journalEntries.push({
                account_code: "4000",
                account_name: "Sales Revenue",
                debit_amount: 0,
                credit_amount: salesAmount,
                description: `Revenue from Invoice ${invoiceNumber}`
            });

            // Credit: VAT Payable
            if (invoice.tax_amount && invoice.tax_amount > 0) {
                journalEntries.push({
                    account_code: "2300",
                    account_name: "VAT Payable",
                    debit_amount: 0,
                    credit_amount: invoice.tax_amount,
                    description: `VAT on Invoice ${invoiceNumber}`
                });
            }

            // COGS entries
            let totalCOGS = 0;
            if (invoice.line_items) {
                for (const item of invoice.line_items) {
                    if (item.item_id) {
                        try {
                            const fullItem = await Item.get(item.item_id);
                            if (fullItem && fullItem.item_type === 'inventory' && fullItem.cost_price && fullItem.cost_price > 0) {
                                totalCOGS += fullItem.cost_price * item.quantity;
                            }
                        } catch (error) {
                            console.warn(`Could not fetch cost price for item ${item.item_id}:`, error);
                        }
                    }
                }
            }
            
            if (totalCOGS > 0) {
                journalEntries.push({
                    account_code: "5000",
                    account_name: "Cost of Goods Sold",
                    debit_amount: totalCOGS,
                    credit_amount: 0,
                    description: `COGS for Invoice ${invoiceNumber}`
                });

                journalEntries.push({
                    account_code: "1300",
                    account_name: "Inventory",
                    debit_amount: 0,
                    credit_amount: totalCOGS,
                    description: `Inventory reduction for Invoice ${invoiceNumber}`
                });
            }

            // Create transaction
            const transaction = await Transaction.create({
                company_id: user.company_id,
                branch_id: headOfficeBranch.id,
                transaction_date: invoice.invoice_date,
                reference_number: `SALE-${invoiceNumber}`,
                description: `Sale to ${clientName} - Invoice ${invoiceNumber}`,
                total_amount: invoice.total_amount,
                currency: invoice.currency || 'KES',
                transaction_type: 'sale',
                journal_entries: journalEntries,
                customer_id: invoice.customer_id,
                invoice_id: invoice.id,
                status: 'posted'
            });

            // Update invoice with transaction reference
            await Invoice.update(invoice.id, {
                ...invoice,
                sale_transaction_id: transaction.id,
            });

            return transaction;
        } catch (error) {
            console.error('Error creating sales transaction:', error);
            throw error;
        }
    }

    /**
     * Generate sequential invoice number for company
     */
    static async generateInvoiceNumber() {
        try {
            const user = await User.me();
            if (!user?.company_id) {
                throw new Error('User company information not found');
            }

            // Get all invoices for this company
            const existingInvoices = await Invoice.filter({ company_id: user.company_id });
            
            // Extract numbers from invoice numbers (assuming format INV-001, INV-002, etc.)
            let maxNumber = 0;
            existingInvoices.forEach(invoice => {
                if (invoice.invoice_number) {
                    const match = invoice.invoice_number.match(/INV-(\d+)/);
                    if (match) {
                        const number = parseInt(match[1]);
                        if (number > maxNumber) {
                            maxNumber = number;
                        }
                    }
                }
            });

            // Generate next number with leading zeros
            const nextNumber = maxNumber + 1;
            return `INV-${nextNumber.toString().padStart(3, '0')}`;
            
        } catch (error) {
            console.error('Error generating invoice number:', error);
            // Fallback to timestamp-based number
            const timestamp = Date.now().toString().slice(-3);
            return `INV-${timestamp}`;
        }
    }
}

export default InvoiceService;