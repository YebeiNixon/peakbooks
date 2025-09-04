
import React, { useState, useEffect } from "react";
import DataService from '../components/services/DataService';
import { Transaction } from "@/api/entities";
import { Account } from "@/api/entities";
import { User } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Plus, Search, Receipt, RefreshCw, Filter, ArrowRightLeft } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { motion } from "framer-motion";

import TransactionForm from "../components/transactions/TransactionForm";
import TransactionList from "../components/transactions/TransactionList";
import AccountsList from "../components/transactions/AccountsList";
import JournalEntryForm from "../components/transactions/JournalEntryForm";
import AuditLogger from "../components/utils/AuditLogger";
import InterAccountTransferModal from "../components/transactions/InterAccountTransferModal";
import PrerequisiteChecker from '../components/utils/PrerequisiteChecker';

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [selectedPeriod, setSelectedPeriod] = useState('this_year');
  const [isLoading, setIsLoading] = useState(true);
  const [activeView, setActiveView] = useState("list"); // 'list' or 'journal'
  const { toast } = useToast();
  const [showTransferModal, setShowTransferModal] = useState(false);

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    setIsLoading(true);
    const result = await DataService.loadTransactionData();
    if(result.success) {
      setTransactions(result.transactions);
      setAccounts(result.accounts);
    } else {
      console.error("Error loading transaction data:", result.error);
      toast({ title: "Error", description: "Could not load transaction data.", variant: "destructive" });
    }
    setIsLoading(false);
  };

  const handleFormSubmit = async (transactionData) => {
    try {
      if (editingTransaction) {
        await Transaction.update(editingTransaction.id, transactionData);
      } else {
        await Transaction.create(transactionData);
      }
      setShowForm(false);
      setEditingTransaction(null);
      loadAllData();
      toast({ title: "Success", description: "Transaction saved successfully.", variant: "default" });
    } catch (error) {
      console.error("Error saving transaction:", error);
      toast({ title: "Error", description: `Failed to save transaction: ${error.message || "Unknown error."}`, variant: "destructive" });
    }
  };
  
  const handleJournalSave = () => {
      setActiveView('list');
      loadAllData();
  };

  const handleEdit = (transaction) => {
    setEditingTransaction(transaction);
    setShowForm(true);
  };

  const filteredTransactions = transactions.filter(transaction => {
    const matchesSearch = transaction.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (transaction.reference_number || '')?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterType === "all" || transaction.transaction_type === filterType;
    return matchesSearch && matchesFilter;
  });

  return (
    <PrerequisiteChecker requiresAccounts={true}>
      <div className="min-h-screen bg-neu-base">
        <div className="p-6 md:p-8 space-y-8">
          <div className="max-w-7xl mx-auto">
            {/* Neumorphic Header */}
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="neu-card p-8"
            >
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 neu-button rounded-3xl flex items-center justify-center">
                    <Receipt className="w-8 h-8 text-neu-accent" />
                  </div>
                  <div>
                    <h1 className="text-4xl font-bold text-neu-text-primary">
                      Transactions & Accounts
                    </h1>
                    <p className="text-neu-text-secondary text-lg mt-2">Manage financial transactions and chart of accounts</p>
                  </div>
                </div>
                
                {/* Period Selector and Action Buttons */}
                <div className="flex items-center gap-4">
                  <div className="neu-card p-4 flex items-center gap-3">
                    <Filter className="w-5 h-5 text-neu-text-secondary" />
                    <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                      <SelectTrigger className="w-48 neu-button border-none text-neu-text-primary">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="neu-card border-none">
                        <SelectItem value="this_week" className="text-neu-text-primary hover:neu-button-hover">This Week</SelectItem>
                        <SelectItem value="this_month" className="text-neu-text-primary hover:neu-button-hover">This Month</SelectItem>
                        <SelectItem value="last_month" className="text-neu-text-primary hover:neu-button-hover">Last Month</SelectItem>
                        <SelectItem value="this_quarter" className="text-neu-text-primary hover:neu-button-hover">This Quarter</SelectItem>
                        <SelectItem value="this_year" className="text-neu-text-primary hover:neu-button-hover">This Year</SelectItem>
                        <SelectItem value="last_year" className="text-neu-text-primary hover:neu-button-hover">Last Year</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <Button 
                    onClick={() => setShowTransferModal(true)}
                    className="neu-button-interactive px-6 py-3 rounded-2xl font-medium transition-all duration-200"
                  >
                    <ArrowRightLeft className="w-4 h-4 mr-2" />
                    Transfer Funds
                  </Button>

                  <Button 
                    onClick={() => setActiveView('journal')}
                    className="neu-button-interactive px-6 py-3 rounded-2xl font-medium transition-all duration-200"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Manual Journal
                  </Button>
                </div>
              </div>
            </motion.div>

            {activeView === 'journal' ? (
                <JournalEntryForm onSave={handleJournalSave} onCancel={() => setActiveView('list')} />
            ) : (
              <div className="neu-card p-2">
                <Tabs defaultValue="transactions" className="space-y-6">
                  <TabsList className="grid w-full grid-cols-2 lg:w-auto neu-inset rounded-2xl p-2">
                    <TabsTrigger 
                      value="transactions"
                      className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all"
                    >
                      Transactions
                    </TabsTrigger>
                    <TabsTrigger 
                      value="accounts"
                      className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all"
                    >
                      Chart of Accounts
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="transactions" className="space-y-6">
                    {/* Search and Filter */}
                    <Card className="neu-card border-none shadow-none">
                      <CardContent className="p-6">
                        <div className="flex flex-col md:flex-row gap-4">
                          <div className="flex-1 relative neu-inset rounded-2xl">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neu-text-secondary w-4 h-4" />
                            <Input
                              placeholder="Search transactions..."
                              value={searchTerm}
                              onChange={(e) => setSearchTerm(e.target.value)}
                              className="pl-10 bg-transparent border-none focus:ring-0 focus:ring-offset-0"
                            />
                          </div>
                          <select
                            value={filterType}
                            onChange={(e) => setFilterType(e.target.value)}
                            className="px-4 py-2 neu-button rounded-2xl text-neu-text-primary focus:outline-none focus:ring-2 focus:ring-neu-accent"
                          >
                            <option value="all">All Types</option>
                            <option value="sale">Sales</option>
                            <option value="purchase">Purchases</option>
                            <option value="expense">Expenses</option>
                            <option value="payment">Payments</option>
                            <option value="receipt">Receipts</option>
                          </select>
                        </div>
                      </CardContent>
                    </Card>

                    {showForm && (
                      <TransactionForm
                        transaction={editingTransaction}
                        accounts={accounts}
                        onSubmit={handleFormSubmit}
                        onCancel={() => {
                          setShowForm(false);
                          setEditingTransaction(null);
                        }}
                      />
                    )}

                    <TransactionList
                      transactions={filteredTransactions}
                      isLoading={isLoading}
                      onEdit={handleEdit}
                      period={selectedPeriod}
                    />
                  </TabsContent>

                  <TabsContent value="accounts">
                    <AccountsList
                      accounts={accounts}
                      isLoading={isLoading}
                      onRefresh={loadAllData}
                    />
                  </TabsContent>
                </Tabs>
              </div>
            )}
          </div>
          
          <InterAccountTransferModal 
            open={showTransferModal} 
            onOpenChange={setShowTransferModal}
            onSuccess={loadAllData}
            accounts={accounts} // Pass accounts to the modal for selection
          />
        </div>
      </div>
    </PrerequisiteChecker>
  );
}
