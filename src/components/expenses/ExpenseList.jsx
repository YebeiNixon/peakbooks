
import React from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Pencil, Trash2, MoreHorizontal, Wallet } from "lucide-react";
import { format } from "date-fns";

export default function ExpenseList({ expenses = [], onEdit = () => {}, onDelete = () => {}, onPayNow = () => {} }) {
  const statusConfig = {
    unpaid: { label: 'Unpaid', color: 'bg-red-100 text-red-800' },
    paid: { label: 'Paid', color: 'bg-green-100 text-green-800' },
    partially_paid: { label: 'Partially Paid', color: 'bg-yellow-100 text-yellow-800' },
  };

  return (
    <Card className="neu-card">
      <CardHeader>
        <CardTitle className="text-neu-text-primary">Expenses</CardTitle>
        <CardDescription className="text-neu-text-secondary">
          All recorded business expenses.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {expenses.length > 0 ? (
              expenses.map(expense => (
                <TableRow key={expense.id}>
                  <TableCell>{format(new Date(expense.expense_date), 'MMM dd, yyyy')}</TableCell>
                  <TableCell>{expense.description}</TableCell>
                  <TableCell className="capitalize">{expense.category?.replace('_', ' ')}</TableCell>
                  <TableCell>KES {expense.amount?.toLocaleString()}</TableCell>
                  <TableCell>
                    <Badge className={`${statusConfig[expense.status]?.color || ''} font-medium`}>
                      {statusConfig[expense.status]?.label || 'Unknown'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0 neu-button">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="neu-card">
                        <DropdownMenuItem onClick={() => onEdit(expense)}>
                          <Pencil className="mr-2 h-4 w-4" />
                          <span>Edit</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onDelete(expense.id)}>
                          <Trash2 className="mr-2 h-4 w-4" />
                          <span>Delete</span>
                        </DropdownMenuItem>
                        {expense.status !== 'paid' && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => onPayNow(expense)}>
                              <Wallet className="mr-2 h-4 w-4" />
                              <span>Pay Now</span>
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-slate-500">No expenses recorded.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
