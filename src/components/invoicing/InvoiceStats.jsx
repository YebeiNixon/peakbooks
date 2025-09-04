import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, FileText, CheckCircle, DollarSign } from 'lucide-react';

export default function InvoiceStats({ invoices = [], transactions = [] }) {
  const stats = useMemo(() => {
    console.log('=== INVOICE STATS DEBUG ===');
    console.log('Input invoices:', invoices.length);
    console.log('Input transactions:', transactions.length);
    
    if (!invoices.length) {
      console.log('No invoices found, returning zero stats');
      return {
        totalInvoices: 0,
        paidInvoices: 0,
        totalRevenue: 0,
        outstandingAmount: 0
      };
    }

    // CRITICAL FIX: Ensure we're working with validated numeric data
    const validatedInvoices = invoices.map(inv => ({
      ...inv,
      total_amount: parseFloat(inv.total_amount) || 0,
      paid_amount: parseFloat(inv.paid_amount) || 0,
      balance_due: parseFloat(inv.balance_due) || (parseFloat(inv.total_amount) || 0) - (parseFloat(inv.paid_amount) || 0)
    }));

    const totalInvoices = validatedInvoices.length;
    const paidInvoices = validatedInvoices.filter(inv => inv.status === 'paid').length;
    
    // CRITICAL FIX: Calculate total revenue from ALL invoices (not just paid ones)
    // This matches what users expect to see
    const totalRevenue = validatedInvoices.reduce((sum, inv) => {
      const amount = parseFloat(inv.total_amount) || 0;
      return sum + amount;
    }, 0);

    // CRITICAL FIX: Calculate outstanding from unpaid invoices
    const outstandingAmount = validatedInvoices
      .filter(inv => inv.status !== 'paid' && inv.status !== 'cancelled' && inv.status !== 'written_off')
      .reduce((sum, inv) => {
        const outstanding = parseFloat(inv.balance_due) || (parseFloat(inv.total_amount) || 0) - (parseFloat(inv.paid_amount) || 0);
        return sum + Math.max(0, outstanding);
      }, 0);

    console.log('Calculated stats:', {
      totalInvoices,
      paidInvoices,
      totalRevenue: Math.round(totalRevenue),
      outstandingAmount: Math.round(outstandingAmount)
    });

    return {
      totalInvoices,
      paidInvoices,
      totalRevenue: Math.round(totalRevenue),
      outstandingAmount: Math.round(outstandingAmount)
    };
  }, [invoices, transactions]);

  const formatCurrency = (amount) => {
    if (typeof amount !== 'number' || isNaN(amount)) return '0';
    return amount.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Invoices</CardTitle>
          <FileText className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.totalInvoices}</div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Paid Invoices</CardTitle>
          <CheckCircle className="h-4 w-4 text-green-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-600">{stats.paidInvoices}</div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
          <TrendingUp className="h-4 w-4 text-blue-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-600">
            KES {formatCurrency(stats.totalRevenue)}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Outstanding</CardTitle>
          <DollarSign className="h-4 w-4 text-orange-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-orange-600">
            KES {formatCurrency(stats.outstandingAmount)}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}