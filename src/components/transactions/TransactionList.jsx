import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { Edit, Eye } from "lucide-react";

export default function TransactionList({ transactions, onEdit, onTransactionSelect }) {
  const handleTransactionClick = (transaction) => {
    // Make onTransactionSelect optional - only call if provided
    if (typeof onTransactionSelect === 'function') {
      onTransactionSelect(transaction);
    }
  };

  return (
    <Card className="neu-card h-full flex flex-col">
      <CardHeader className="p-6">
        <CardTitle className="text-xl font-bold text-slate-800">
          All Transactions ({transactions.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-grow overflow-y-auto p-6">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead className="text-right">Amount (KES)</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.length > 0 ? (
                transactions.map((transaction) => (
                  <TableRow 
                    key={transaction.id} 
                    className="cursor-pointer hover:bg-gray-50/50" 
                    onClick={() => handleTransactionClick(transaction)}
                  >
                    <TableCell>{format(new Date(transaction.transaction_date), 'dd MMM, yyyy')}</TableCell>
                    <TableCell className="font-medium">
                      <div className="truncate max-w-48" title={transaction.description}>
                        {transaction.description}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {transaction.transaction_type?.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {transaction.reference_number || 'N/A'}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {transaction.total_amount?.toLocaleString(undefined, { 
                        minimumFractionDigits: 2, 
                        maximumFractionDigits: 2 
                      })}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {onEdit && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation(); // Prevent row click
                              onEdit(transaction);
                            }}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation(); // Prevent row click
                            handleTransactionClick(transaction);
                          }}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan="6" className="text-center h-24 text-neu-text-secondary">
                    No transactions found.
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