
import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import FinancialReportingService from '../../services/FinancialReportingService';

const COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f97316', '#ef4444', '#64748b'];

export default function SalesByItem({ invoices = [], period = 'this_year' }) {
    const salesData = useMemo(() => {
        if (!invoices || !Array.isArray(invoices)) return [];
        // The component now expects 'invoices' prop directly.
        return FinancialReportingService.calculateSalesByItem(invoices, period);
    }, [invoices, period]);
  
    if (salesData.length === 0) {
        return <div className="text-slate-500 h-[350px] flex items-center justify-center">No sales data found for items in this period.</div>
    }

    const formatCurrency = (amount) => `KES ${Math.round(amount).toLocaleString()}`;
    const topItemsByRevenue = [...salesData].sort((a,b) => b.revenue - a.revenue).slice(0, 6);

    return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Items Chart */}
        <div className="h-96">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topItemsByRevenue} layout="vertical" margin={{ top: 5, right: 30, left: 100, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" tickFormatter={(value) => `KES ${(value / 1000)}k`} />
                    <YAxis dataKey="name" type="category" width={100} />
                    <Tooltip 
                        formatter={(value) => formatCurrency(value)} 
                        cursor={{ fill: 'rgba(239, 246, 255, 0.5)' }} 
                        contentStyle={{
                            background: "rgba(255, 255, 255, 0.8)",
                            backdropFilter: "blur(5px)",
                            borderRadius: "10px",
                            border: "1px solid rgba(200, 200, 200, 0.5)"
                        }}
                    />
                    <Bar dataKey="revenue" name="Revenue">
                        {topItemsByRevenue.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>

        {/* Detailed Table */}
        <div className="max-h-96 overflow-y-auto">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Item/Service</TableHead>
                        <TableHead className="text-right">Qty Sold</TableHead>
                        <TableHead className="text-right">Revenue</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {salesData.map((item, index) => (
                        <TableRow key={index}>
                            <TableCell className="font-medium">{item.name}</TableCell>
                            <TableCell className="text-right">{item.quantity.toLocaleString()}</TableCell>
                            <TableCell className="text-right font-medium text-green-600">
                                {formatCurrency(item.revenue)}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    </div>
  );
}
