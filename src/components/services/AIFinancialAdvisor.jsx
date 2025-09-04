import { InvokeLLM } from '@/api/integrations';
import AccountBalanceService from './AccountBalanceService';

/**
 * AI Financial Advisor - The world's most intelligent accounting assistant
 * Provides real-time financial intelligence, predictions, and strategic advice
 */
class AIFinancialAdvisor {

    /**
     * Generate comprehensive financial health analysis from pre-loaded data
     */
    static async generateFinancialHealthReport(data) {
        try {
            const { transactions, invoices, expenses, customers, accounts } = data;

            // Calculate account balances from the provided data
            const accountBalances = AccountBalanceService.getAccountBalancesFromData(accounts, transactions, new Date());

            // Calculate key metrics
            const metrics = this.calculateFinancialMetrics(transactions, invoices, expenses, accountBalances);

            // Generate AI analysis
            const analysis = await InvokeLLM({
                prompt: `As a world-class CFO, analyze this Kenyan SME's financial data and provide actionable insights:

FINANCIAL METRICS:
- Monthly Revenue: KES ${metrics.monthlyRevenue.toLocaleString()}
- Monthly Expenses: KES ${metrics.monthlyExpenses.toLocaleString()}
- Gross Profit Margin: ${metrics.grossProfitMargin.toFixed(2)}%
- Cash Flow: KES ${metrics.cashFlow.toLocaleString()}
- Outstanding Receivables: KES ${metrics.outstandingReceivables.toLocaleString()}
- Current Ratio: ${metrics.currentRatio.toFixed(2)}
- Debt-to-Equity: ${metrics.debtToEquity.toFixed(2)}
- Customer Count: ${customers.length}
- Average Invoice Value: KES ${metrics.avgInvoiceValue.toLocaleString()}
- Days Sales Outstanding: ${metrics.daysSalesOutstanding.toFixed(0)} days
- Expense Categories: ${JSON.stringify(metrics.expenseBreakdown)}

CONTEXT:
- This is a Kenyan SME operating in a developing market
- KRA tax compliance is critical
- M-Pesa and mobile money are primary payment methods
- Cash flow is typically the biggest challenge for SMEs

Provide:
1. Overall Financial Health Score (1-100)
2. Top 3 Critical Issues requiring immediate attention
3. Top 3 Growth Opportunities with specific KES impact estimates
4. Cash flow predictions for next 3 months
5. Specific actionable recommendations with implementation steps
6. Risk assessment and mitigation strategies
7. Benchmarking against typical Kenyan SMEs in this sector

Be specific, actionable, and focus on practical steps that will improve their business.`,
                add_context_from_internet: false,
                response_json_schema: {
                    type: "object",
                    properties: {
                        financial_health_score: { type: "number" },
                        critical_issues: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    issue: { type: "string" },
                                    impact: { type: "string" },
                                    urgency: { type: "string" },
                                    action_steps: { type: "array", items: { type: "string" } }
                                }
                            }
                        },
                        growth_opportunities: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    opportunity: { type: "string" },
                                    potential_impact_kes: { type: "number" },
                                    implementation_steps: { type: "array", items: { type: "string" } },
                                    timeline: { type: "string" }
                                }
                            }
                        },
                        cash_flow_prediction: {
                            type: "object",
                            properties: {
                                month_1_flow: { type: "number" },
                                month_2_flow: { type: "number" },
                                month_3_flow: { type: "number" },
                                confidence_level: { type: "string" }
                            }
                        },
                        recommendations: { type: "array", items: { type: "string" } },
                        risk_assessment: { type: "array", items: { type: "string" } },
                        benchmarking: { type: "string" }
                    }
                }
            });
            return { success: true, analysis };
        } catch (error) {
            console.error('Error generating AI financial analysis:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Generate smart alerts from pre-loaded data
     */
    static async generateSmartAlerts(data) {
        const { invoices, expenses } = data;
        let alerts = [];

        // Check for large overdue invoices
        const overdueInvoices = invoices.filter(inv => inv.status === 'overdue' && inv.total_amount > 50000);
        if (overdueInvoices.length > 0) {
            const largestOverdue = overdueInvoices.sort((a,b) => b.total_amount - a.total_amount)[0];
            alerts.push({
                type: 'critical',
                title: 'Large Overdue Invoice',
                message: `Invoice #${largestOverdue.invoice_number} to ${largestOverdue.client_name} for KES ${largestOverdue.total_amount.toLocaleString()} is significantly overdue.`,
                action: 'Follow up immediately to secure payment.'
            });
        }

        // Check for unusual expense spikes
        const recentExpenses = expenses.filter(exp => new Date(exp.expense_date) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000));
        const expenseByCategory = recentExpenses.reduce((acc, exp) => {
            acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
            return acc;
        }, {});
        
        for (const category in expenseByCategory) {
            if (expenseByCategory[category] > 100000) { // Example threshold
                 alerts.push({
                    type: 'warning',
                    title: 'High Spending Alert',
                    message: `Spending in '${category}' category has reached KES ${expenseByCategory[category].toLocaleString()} this month.`,
                    action: 'Review expenses in this category for potential savings.'
                });
            }
        }

        return alerts;
    }

    /**
     * Calculate key financial metrics from raw data
     */
    static calculateFinancialMetrics(transactions, invoices, expenses, accountBalances) {
        // Simple calculations for demonstration
        const monthlyRevenue = invoices.filter(i => i.status === 'paid').reduce((sum, inv) => sum + inv.total_amount, 0);
        const monthlyExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
        
        const assets = accountBalances.filter(a => a.account_type === 'asset').reduce((sum, a) => sum + a.balance, 0);
        const liabilities = accountBalances.filter(a => a.account_type === 'liability').reduce((sum, a) => sum + a.balance, 0);
        const equity = accountBalances.filter(a => a.account_type === 'equity').reduce((sum, a) => sum + a.balance, 0);
        
        const currentAssets = accountBalances.filter(a => a.account_subtype === 'current_asset').reduce((sum, a) => sum + a.balance, 0);
        const currentLiabilities = accountBalances.filter(a => a.account_subtype === 'current_liability').reduce((sum, a) => sum + a.balance, 0);

        const outstandingReceivables = accountBalances.find(a => a.account_code === '1200')?.balance || 0;
        
        const expenseBreakdown = expenses.reduce((acc, exp) => {
            acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
            return acc;
        }, {});

        return {
            monthlyRevenue,
            monthlyExpenses,
            grossProfitMargin: monthlyRevenue > 0 ? ((monthlyRevenue - (expenseBreakdown['cost_of_sales'] || 0)) / monthlyRevenue) * 100 : 0,
            cashFlow: monthlyRevenue - monthlyExpenses, // Simplified
            outstandingReceivables,
            currentRatio: currentLiabilities > 0 ? currentAssets / currentLiabilities : 0,
            debtToEquity: equity > 0 ? liabilities / equity : 0,
            avgInvoiceValue: invoices.length > 0 ? invoices.reduce((sum, inv) => sum + inv.total_amount, 0) / invoices.length : 0,
            daysSalesOutstanding: monthlyRevenue > 0 ? (outstandingReceivables / monthlyRevenue) * 30 : 0,
            expenseBreakdown
        };
    }
}

export default AIFinancialAdvisor;