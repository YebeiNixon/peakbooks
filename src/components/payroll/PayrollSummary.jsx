import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users, FileText } from 'lucide-react';

export default function PayrollSummary({ payrollRuns = [] }) {
    if (!payrollRuns || payrollRuns.length === 0) {
        return (
            <div className="text-center py-8">
                <Users className="w-12 h-12 text-neu-text-secondary mx-auto mb-4" />
                <p className="text-neu-text-secondary">No payroll data found for the selected period.</p>
            </div>
        );
    }

    // For simplicity, let's just show the latest payroll run
    const latestRun = payrollRuns.sort((a, b) => new Date(b.end_date) - new Date(a.end_date))[0];
    const { payslips = [] } = latestRun;

    const formatCurrency = (amount) => `KES ${amount?.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2}) || '0.00'}`;

    return (
        <div className="space-y-6">
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <FileText className="w-5 h-5 text-neu-accent" />
                        Payroll Summary for {latestRun.payroll_period}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                        <div className="neu-inset p-4 rounded-lg text-center">
                            <p className="text-sm text-neu-text-secondary">Total Gross Pay</p>
                            <p className="text-xl font-bold text-green-600">{formatCurrency(latestRun.total_gross_pay)}</p>
                        </div>
                        <div className="neu-inset p-4 rounded-lg text-center">
                            <p className="text-sm text-neu-text-secondary">Total Deductions</p>
                            <p className="text-xl font-bold text-red-600">{formatCurrency(latestRun.total_deductions)}</p>
                        </div>
                        <div className="neu-inset p-4 rounded-lg text-center">
                            <p className="text-sm text-neu-text-secondary">Total Net Pay</p>
                            <p className="text-xl font-bold text-blue-600">{formatCurrency(latestRun.total_net_pay)}</p>
                        </div>
                    </div>
                    
                    <h3 className="font-semibold text-lg mb-2">Employee Breakdown</h3>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Employee Name</TableHead>
                                    <TableHead className="text-right">Gross Pay</TableHead>
                                    <TableHead className="text-right">Deductions</TableHead>
                                    <TableHead className="text-right">Net Pay</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {payslips.map((slip, index) => (
                                    <TableRow key={index}>
                                        <TableCell>{slip.employee_name}</TableCell>
                                        <TableCell className="text-right">{formatCurrency(slip.gross_pay)}</TableCell>
                                        <TableCell className="text-right">{formatCurrency(slip.deductions?.total_deductions || 0)}</TableCell>
                                        <TableCell className="text-right font-semibold">{formatCurrency(slip.net_pay)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}