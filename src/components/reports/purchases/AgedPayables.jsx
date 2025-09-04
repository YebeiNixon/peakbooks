import React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from '@/components/ui/badge';
import { differenceInDays, parseISO } from 'date-fns';

const calculateAging = (expenses, suppliers) => {
    const supplierMap = suppliers.reduce((acc, supplier) => {
        acc[supplier.id] = supplier.supplier_name;
        return acc;
    }, {});

    const today = new Date();
    const agingData = {
        current: { total: 0, expenses: [] },
        '1-30': { total: 0, expenses: [] },
        '31-60': { total: 0, expenses: [] },
        '61-90': { total: 0, expenses: [] },
        '90+': { total: 0, expenses: [] },
    };

    expenses
        .filter(exp => exp.status !== 'paid')
        .forEach(expense => {
            const daysOverdue = differenceInDays(today, parseISO(expense.due_date));
            let category = 'current';
            if (daysOverdue > 90) category = '90+';
            else if (daysOverdue > 60) category = '61-90';
            else if (daysOverdue > 30) category = '31-60';
            else if (daysOverdue > 0) category = '1-30';
            
            agingData[category].total += expense.amount;
            agingData[category].expenses.push({
                ...expense,
                supplierName: supplierMap[expense.supplier_id] || 'Unknown Supplier',
                daysOverdue: daysOverdue > 0 ? daysOverdue : 0,
            });
        });
    return agingData;
};

export default function AgedPayables({ expenses, suppliers }) {
    if (!expenses || !suppliers) return <div className="text-neu-text-secondary">Loading payables data...</div>;

    const agingData = calculateAging(expenses, suppliers);
    const allExpenses = Object.values(agingData).flatMap(cat => cat.expenses);

    return (
        <div>
            <div className="grid grid-cols-5 gap-4 mb-6 text-center">
                {Object.entries(agingData).map(([key, value]) => (
                    <div key={key} className="neu-card p-4">
                        <h4 className="font-semibold text-neu-text-secondary">{key === 'current' ? 'Current' : `${key} Days`}</h4>
                        <p className="text-xl font-bold text-neu-text-primary mt-2">{`KES ${value.total.toLocaleString()}`}</p>
                    </div>
                ))}
            </div>

            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Supplier</TableHead>
                        <TableHead>Bill #</TableHead>
                        <TableHead>Due Date</TableHead>
                        <TableHead className="text-right">Amount Due</TableHead>
                        <TableHead className="text-right">Days Overdue</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {allExpenses.length > 0 ? allExpenses.map(expense => (
                        <TableRow key={expense.id}>
                            <TableCell>{expense.supplierName}</TableCell>
                            <TableCell>{expense.reference_number || 'N/A'}</TableCell>
                            <TableCell>{new Date(expense.due_date).toLocaleDateString()}</TableCell>
                            <TableCell className="text-right">{`KES ${expense.amount.toLocaleString()}`}</TableCell>
                            <TableCell className="text-right">
                                <Badge variant={expense.daysOverdue > 60 ? 'destructive' : expense.daysOverdue > 30 ? 'warning' : 'default'}>
                                    {expense.daysOverdue}
                                </Badge>
                            </TableCell>
                        </TableRow>
                    )) : (
                        <TableRow>
                            <TableCell colSpan={5} className="text-center">No outstanding payables.</TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </div>
    );
}