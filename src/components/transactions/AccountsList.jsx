
import React, { useState } from "react";
import { Account } from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Landmark } from "lucide-react"; 
import { useToast } from "@/components/ui/use-toast"; 
import ChartOfAccountsService from '../services/ChartOfAccountsService'; 

// AssetRevaluationModal component definition has been removed as per the outline's implied changes.

const accountTypeColors = {
  asset: "bg-blue-100 text-blue-800 border-blue-200",
  liability: "bg-red-100 text-red-800 border-red-200",
  equity: "bg-purple-100 text-purple-800 border-purple-200",
  revenue: "bg-green-100 text-green-800 border-green-200",
  expense: "bg-orange-100 text-orange-800 border-orange-200"
};

export default function AccountsList({ accounts = [], onAccountSelect }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false); 
  const { toast } = useToast();

  const handleInitializeCoA = async () => {
    setIsLoading(true);
    const result = await ChartOfAccountsService.initializeChartOfAccounts();
    if (result.success) {
      toast({
        title: "Chart of Accounts Initialized",
        description: result.message
      });
      // In a real application, you would trigger a refresh of the accounts list here
      // For now, we'll assume the parent component fetches on mount and this
      // would imply a new fetch after initialization.
      // E.g., if onRefresh was passed, it would be called here.
    } else {
      toast({
        title: "Initialization Failed",
        description: result.error,
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  // Ensure accounts is always an array before filtering
  const safeAccounts = Array.isArray(accounts) ? accounts : [];
  
  const filteredAccounts = safeAccounts.filter(account =>
    account.account_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    account.account_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    account.account_type?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Card className="neu-card h-full flex flex-col">
      <CardHeader className="p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-neu-text-primary flex items-center gap-3">
            <Landmark className="h-6 w-6 text-neu-primary-blue" />
            Chart of Accounts
          </h2>
          <Button onClick={handleInitializeCoA} disabled={isLoading || safeAccounts.length > 0} className="neu-button-interactive">
            {isLoading ? 'Initializing...' : 'Initialize Standard CoA'}
          </Button>
        </div>
        <div className="relative mt-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search accounts..."
            className="pl-9 pr-4 py-2 w-full border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all shadow-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </CardHeader>
      <CardContent className="flex-grow overflow-y-auto p-6">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Account Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Balance (KES)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredAccounts.length > 0 ? (
              filteredAccounts.map((account) => (
                <TableRow key={account.id} className="cursor-pointer hover:bg-gray-50/50" onClick={() => onAccountSelect?.(account)}>
                  <TableCell className="font-mono">{account.account_code}</TableCell>
                  <TableCell className="font-medium">{account.account_name}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {account.account_type?.replace('_', ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {account.balance?.toLocaleString('en-KE', { 
                      style: 'currency', 
                      currency: 'KES', 
                      minimumFractionDigits: 2, 
                      maximumFractionDigits: 2 
                    })}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={4} className="h-24 text-center text-gray-500">
                  {safeAccounts.length === 0 && !isLoading ? (
                    <span>No accounts found. Consider initializing a standard Chart of Accounts.</span>
                  ) : (
                    <span>No accounts match your search.</span>
                  )}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
