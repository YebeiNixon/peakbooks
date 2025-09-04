import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Users, DollarSign, Clock, TrendingUp, HandCoins } from 'lucide-react';
import { differenceInDays } from 'date-fns';

const KpiCard = ({ title, value, description, icon }) => {
  const Icon = icon;
  return (
    <Card className="neu-card">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-5 w-5 text-neu-text-secondary" />
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold text-neu-text-primary">{value}</div>
        <p className="text-xs text-neu-text-secondary">{description}</p>
      </CardContent>
    </Card>
  );
};

export default function KPIDashboard({ invoices = [], expenses = [], customers = [] }) {
    
    // --- KPI Calculations ---
    const totalRevenue = (invoices || []).reduce((sum, inv) => sum + (inv.total_amount || 0), 0);
    const totalCustomers = (customers || []).length;
    const paidInvoices = (invoices || []).filter(inv => inv.status === 'paid' && inv.payments_received?.length > 0);

    // 1. Average Revenue Per Customer
    const avgRevenuePerCustomer = totalCustomers > 0 ? (totalRevenue / totalCustomers) : 0;

    // 2. Average Invoice Value
    const avgInvoiceValue = invoices.length > 0 ? (totalRevenue / invoices.length) : 0;

    // 3. Average Days to Pay
    const paymentDurations = paidInvoices.map(inv => {
        const invoiceDate = new Date(inv.invoice_date);
        // Find the latest payment date
        const lastPaymentDate = new Date(Math.max(...inv.payments_received.map(p => new Date(p.payment_date))));
        return differenceInDays(lastPaymentDate, invoiceDate);
    }).filter(days => days >= 0);
    
    const avgDaysToPay = paymentDurations.length > 0 
        ? (paymentDurations.reduce((sum, days) => sum + days, 0) / paymentDurations.length).toFixed(0)
        : 'N/A';

    // 4. Paid vs. Unpaid Invoices Ratio
    const unpaidInvoices = (invoices || []).length - paidInvoices.length;
    const paidRatio = invoices.length > 0 ? ((paidInvoices.length / invoices.length) * 100).toFixed(0) : '0';

    // 5. Total Expenses
    const totalExpensesValue = (expenses || []).reduce((sum, exp) => sum + (exp.amount || 0), 0);

    return (
        <div>
            <div className="mb-6">
                <h3 className="text-xl font-semibold text-neu-text-primary">Key Performance Indicators (KPIs)</h3>
                <p className="text-neu-text-secondary">Monitor the most important metrics for your business growth and efficiency.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <KpiCard
                    title="Total Revenue"
                    value={`KES ${totalRevenue.toLocaleString()}`}
                    description="Total value from all invoices"
                    icon={DollarSign}
                />
                <KpiCard
                    title="Average Revenue Per Customer"
                    value={`KES ${avgRevenuePerCustomer.toLocaleString()}`}
                    description={`Based on ${totalCustomers} customers`}
                    icon={Users}
                />
                <KpiCard
                    title="Average Days to Pay"
                    value={`${avgDaysToPay} Days`}
                    description="Average time customers take to pay"
                    icon={Clock}
                />
                 <KpiCard
                    title="Average Invoice Value"
                    value={`KES ${avgInvoiceValue.toLocaleString()}`}
                    description="Average value of a single invoice"
                    icon={DollarSign}
                />
                <KpiCard
                    title="Invoice Paid Rate"
                    value={`${paidRatio}%`}
                    description={`${paidInvoices.length} of ${invoices.length} invoices paid`}
                    icon={TrendingUp}
                />
                 <KpiCard
                    title="Total Expenses"
                    value={`KES ${totalExpensesValue.toLocaleString()}`}
                    description="Total recorded business expenses"
                    icon={HandCoins}
                />
            </div>
        </div>
    );
}