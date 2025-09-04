import React, { useState, useEffect } from 'react';
import { EWalletTransaction } from '@/api/entities';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';

export default function EWalletTransactions({ walletId }) {
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!walletId) {
      setIsLoading(false);
      return;
    }

    const fetchTransactions = async () => {
      setIsLoading(true);
      try {
        const fetchedTransactions = await EWalletTransaction.filter(
          { wallet_id: walletId },
          '-created_date'
        );
        setTransactions(fetchedTransactions || []);
      } catch (error) {
        console.error("Failed to load e-wallet transactions:", error);
        setTransactions([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchTransactions();
  }, [walletId]);

  const getTransactionIcon = (type) => {
    switch (type) {
      case 'topup':
        return <ArrowDownLeft className="h-4 w-4 text-green-500" />;
      case 'payment':
        return <ArrowUpRight className="h-4 w-4 text-red-500" />;
      default:
        return null;
    }
  };

  const getStatusBadge = (status) => {
      switch(status) {
          case 'completed': return <Badge className="bg-green-100 text-green-800">Completed</Badge>
          case 'pending': return <Badge className="bg-yellow-100 text-yellow-800">Pending</Badge>
          case 'failed': return <Badge variant="destructive">Failed</Badge>
          default: return <Badge variant="secondary">{status}</Badge>
      }
  }

  if (isLoading) {
      return (
          <div className="space-y-3 mt-6">
              {Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
          </div>
      )
  }

  return (
    <Card className="neu-card mt-8">
      <CardHeader>
        <CardTitle>Transaction History</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="neu-inset rounded-2xl p-2">
            <Table>
            <TableHeader>
                <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {transactions.length > 0 ? transactions.map((tx) => (
                <TableRow key={tx.id}>
                    <TableCell>{format(new Date(tx.created_date), 'MMM dd, yyyy, p')}</TableCell>
                    <TableCell className="capitalize flex items-center gap-2">
                    {getTransactionIcon(tx.transaction_type)}
                    {tx.transaction_type}
                    </TableCell>
                    <TableCell>{tx.description}</TableCell>
                    <TableCell>{getStatusBadge(tx.status)}</TableCell>
                    <TableCell className={`text-right font-medium ${tx.transaction_type === 'topup' ? 'text-green-600' : 'text-red-600'}`}>
                    {tx.transaction_type === 'topup' ? '+' : '-'} KES {tx.amount.toLocaleString()}
                    </TableCell>
                </TableRow>
                )) : (
                    <TableRow>
                        <TableCell colSpan="5" className="text-center py-10 text-neu-text-secondary">
                            No transactions yet.
                        </TableCell>
                    </TableRow>
                )}
            </TableBody>
            </Table>
        </div>
      </CardContent>
    </Card>
  );
}