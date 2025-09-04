import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Users } from 'lucide-react';
import { format } from 'date-fns';

export default function EmployeeDetailsReport({ employees = [] }) {
    if (!employees || employees.length === 0) {
        return (
            <div className="text-center py-8">
                <Users className="w-12 h-12 text-neu-text-secondary mx-auto mb-4" />
                <p className="text-neu-text-secondary">No employees found.</p>
            </div>
        );
    }
    
    const formatCurrency = (amount) => `KES ${amount?.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2}) || '0.00'}`;

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-neu-accent" />
                    Employee Details Report
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Position</TableHead>
                                <TableHead>Basic Salary</TableHead>
                                <TableHead>Hire Date</TableHead>
                                <TableHead>Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {employees.map((employee) => (
                                <TableRow key={employee.id}>
                                    <TableCell className="font-medium">{employee.full_name}</TableCell>
                                    <TableCell>{employee.position}</TableCell>
                                    <TableCell>{formatCurrency(employee.basic_salary)}</TableCell>
                                    <TableCell>{format(new Date(employee.hire_date), 'MMM dd, yyyy')}</TableCell>
                                    <TableCell>
                                        <Badge className={employee.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                                            {employee.is_active ? 'Active' : 'Inactive'}
                                        </Badge>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    );
}