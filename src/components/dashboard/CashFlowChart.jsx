import React, { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { format, subMonths, startOfMonth, endOfMonth } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, TrendingDown, ArrowRightLeft } from "lucide-react";

export default function CashFlowChart({ transactions = [], isLoading }) {
  const cashFlowData = useMemo(() => {
    const months = 12; // Show last 12 months
    const dataByMonth = {};

    // Initialize months
    for (let i = months - 1; i >= 0; i--) {
      const monthStart = startOfMonth(subMonths(new Date(), i));
      const monthLabel = format(monthStart, "MMM yy");
      dataByMonth[monthLabel] = {
        month: monthLabel,
        date: monthStart,
        cashIn: 0,
        cashOut: 0,
      };
    }

    // Populate with transaction data
    transactions.forEach(t => {
      const tDate = new Date(t.transaction_date);
      if (isNaN(tDate.getTime())) return;

      const monthLabel = format(startOfMonth(tDate), "MMM yy");

      if (dataByMonth[monthLabel]) {
        if (t.transaction_type === 'receipt' || t.transaction_type === 'sale') {
          dataByMonth[monthLabel].cashIn += t.total_amount || 0;
        }
        if (t.transaction_type === 'payment' || t.transaction_type === 'expense') {
          dataByMonth[monthLabel].cashOut += t.total_amount || 0;
        }
      }
    });

    return Object.values(dataByMonth).sort((a, b) => a.date - b.date);
  }, [transactions]);

  const totalIn = cashFlowData.reduce((sum, month) => sum + month.cashIn, 0);
  const totalOut = cashFlowData.reduce((sum, month) => sum + month.cashOut, 0);

  if (isLoading) {
    return (
      <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
        <CardHeader>
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
      <CardHeader className="pb-2">
        <CardTitle className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <ArrowRightLeft className="w-5 h-5"/>
            Monthly Cash Flow
        </CardTitle>
        <div className="flex gap-6 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-green-500 rounded"></div>
            <span className="text-slate-600">In: KES {totalIn.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-red-500 rounded"></div>
            <span className="text-slate-600">Out: KES {totalOut.toLocaleString()}</span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={cashFlowData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis 
                dataKey="month" 
                stroke="#64748b"
                fontSize={12}
                interval={Math.floor(cashFlowData.length / 6)}
              />
              <YAxis 
                stroke="#64748b"
                fontSize={12}
                tickFormatter={(value) => `KES ${value/1000}k`}
              />
              <Tooltip 
                formatter={(value, name) => [`KES ${value.toLocaleString()}`, name === 'cashIn' ? 'Cash In' : 'Cash Out']}
                labelStyle={{ color: '#1e293b' }}
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                }}
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="cashIn"
                name="Cash In"
                stroke="#10b981" 
                strokeWidth={3}
                dot={{ r: 4 }}
              />
              <Line 
                type="monotone" 
                dataKey="cashOut"
                name="Cash Out"
                stroke="#ef4444" 
                strokeWidth={3}
                dot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}