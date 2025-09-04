import { filterDataByPeriod } from '../reports/utils/date-filters';

class FinancialReportingService {
    /**
     * Aggregates sales data by item from a list of invoices for a specific period.
     * @param {Array} invoices - The list of invoice objects.
     * @param {String} period - The time period to filter by (e.g., 'this_year').
     * @returns {Array} An array of objects, each containing item sales data { name, quantity, revenue }.
     */
    calculateSalesByItem(invoices, period) {
        const filteredInvoices = filterDataByPeriod(invoices, period, 'invoice_date');

        const itemSales = filteredInvoices.reduce((acc, invoice) => {
            if (!invoice.line_items || !Array.isArray(invoice.line_items)) {
                return acc;
            }

            invoice.line_items.forEach(item => {
                // Use item description as the primary identifier for aggregation.
                const itemName = item.description || 'Uncategorized Item';
                if (!acc[itemName]) {
                    acc[itemName] = {
                        name: itemName,
                        quantity: 0,
                        revenue: 0,
                    };
                }
                acc[itemName].quantity += parseFloat(item.quantity) || 0;
                acc[itemName].revenue += parseFloat(item.total) || 0;
            });

            return acc;
        }, {});

        // Convert the aggregated object to an array and sort by revenue.
        return Object.values(itemSales).sort((a, b) => b.revenue - a.revenue);
    }
}

export default new FinancialReportingService();