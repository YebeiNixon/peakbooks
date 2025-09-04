
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from 'date-fns';
import { ArrowUpRight, ArrowDownLeft, Receipt } from 'lucide-react';

export default function RecentTransactions({ transactions = [] }) {
    // DEFENSIVE PROGRAMMING: Ensure transactions is an array before using .find() or other array methods
    const safeTransactions = Array.isArray(transactions) ? transactions : [];
    
    const recent = safeTransactions
        .filter(tx => tx && tx.transaction_date) // Ensure transaction has required fields
        .sort((a, b) => {
            try {
                return new Date(b.transaction_date) - new Date(a.transaction_date);
            } catch (error) {
                // Handle cases where date parsing might fail, e.g., return 0 to keep original order or based on specific error handling
                console.error("Error parsing date in RecentTransactions:", error);
                return 0; // Treat as equal if date parsing fails
            }
        })
        .slice(0, 7);

    const getTransactionType = (transaction) => {
        if (!transaction || !transaction.transaction_type) {
            return {
                icon: <Receipt className="w-4 h-4 text-gray-400" />,
                color: 'text-gray-400',
                sign: '',
            };
        }

        if (['sale', 'receipt'].includes(transaction.transaction_type)) {
            return {
                icon: <ArrowUpRight className="w-4 h-4 text-green-600" />,
                color: 'text-green-600',
                sign: '+',
            };
        }
        return {
            icon: <ArrowDownLeft className="w-4 h-4 text-red-500" />,
            color: 'text-red-500',
            sign: '-',
        };
    };

    return (
        <div className="neu-card h-full">
            <CardHeader className="p-6 pb-4">
                <CardTitle className="text-lg font-bold text-neu-text-primary flex items-center gap-3">
                    <div className="w-8 h-8 neu-button rounded-2xl flex items-center justify-center">
                        <Receipt className="w-4 h-4 text-neu-accent" />
                    </div>
                    Recent Transactions
                </CardTitle>
                <CardDescription className="text-neu-text-secondary">Your latest financial activities.</CardDescription>
            </CardHeader>
            <CardContent className="p-6">
                {recent.length > 0 ? (
                    <div className="neu-inset rounded-2xl p-4">
                        <Table>
                            <TableHeader>
                                <TableRow className="border-none hover:bg-transparent">
                                    <TableHead className="text-neu-text-secondary font-medium">Date</TableHead>
                                    <TableHead className="text-neu-text-secondary font-medium">Description</TableHead>
                                    <TableHead className="text-right text-neu-text-secondary font-medium">Amount</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {recent.map(tx => {
                                    const type = getTransactionType(tx);
                                    return (
                                        <TableRow key={tx.id} className="border-none hover:bg-gray-50/50">
                                            <TableCell className="text-neu-text-secondary">
                                                {format(new Date(tx.transaction_date), 'MMM dd')}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    {type.icon}
                                                    <span className="text-neu-text-primary">{tx.description}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className={`text-right font-medium ${type.color}`}>
                                                {type.sign} KES {tx.total_amount?.toLocaleString()}
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </div>
                ) : (
                    <div className="text-center text-neu-text-secondary py-8 neu-inset rounded-2xl">
                        <p>No transactions recorded yet.</p>
                    </div>
                )}
            </CardContent>
        </div>
    );
}
