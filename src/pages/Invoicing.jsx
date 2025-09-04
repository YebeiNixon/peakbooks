
import React, { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useToast } from '@/components/ui/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Filter, RefreshCw } from 'lucide-react';
import DataService from '../components/services/DataService';
import InvoiceList from '../components/invoicing/InvoiceList';
import InvoiceView from '../components/invoicing/InvoiceView';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, Users, CreditCard } from 'lucide-react'; // Removed StickyNote as Credit Notes tab is removed
import CustomersTab from '../components/invoicing/CustomersTab';
import PaymentsTab from '../components/invoicing/PaymentsTab';
// import CreditNoteTab from '../components/invoicing/CreditNoteTab'; // Removed as Credit Notes tab is removed
import QuotationList from '../components/invoicing/QuotationList';
import { Skeleton } from '@/components/ui/skeleton';

export default function InvoicingPage() {
    const [data, setData] = useState({
        invoices: [],
        customers: [],
        items: [],
        recurringInvoices: [],
        creditNotes: [], // Keep data state for creditNotes in case it's used elsewhere or for future features
        transactions: [],
        quotations: [],
        bankAccounts: [],
        companyProfile: null,
        user: null
    });
    const [selectedInvoice, setSelectedInvoice] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedPeriod, setSelectedPeriod] = useState('this_year');
    const { toast } = useToast();

    const loadInvoicingData = useCallback(async () => {
        setIsLoading(true); // Ensure loading state is true at the start
        const result = await DataService.loadInvoicingData();
        if (result.success) {
            setData(result);
        } else {
            toast({
                title: "Error",
                description: result.error?.message || "Failed to load invoicing data.",
                variant: "destructive",
            });
        }
        setIsLoading(false);
    }, [toast]);

    useEffect(() => {
        loadInvoicingData();
    }, [loadInvoicingData]);

    const handleSelectInvoice = (invoice) => {
        setSelectedInvoice(invoice);
    };

    const handleCloseInvoiceView = () => {
        setSelectedInvoice(null);
    };

    const handleRefresh = () => {
        DataService.clearCache(); // Clear all cache on manual refresh
        loadInvoicingData();
        handleCloseInvoiceView();
    };
    
    return (
        <div className="min-h-screen bg-neu-base">
            <div className="p-4 sm:p-6 lg:p-8">
                <div className="max-w-screen-2xl mx-auto space-y-8">
                    {/* Neumorphic Header */}
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="neu-card p-8"
                    >
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                            <div className="flex items-center gap-4">
                                <div className="w-16 h-16 neu-button rounded-3xl flex items-center justify-center">
                                    <FileText className="w-8 h-8 text-neu-accent" />
                                </div>
                                <div>
                                    <h1 className="text-4xl font-bold text-neu-text-primary">Invoicing</h1>
                                    <p className="text-neu-text-secondary text-lg mt-2">Create, send, and manage your invoices and payments.</p>
                                </div>
                            </div>
                            
                            {/* Period Selector */}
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
                                    onClick={handleRefresh}
                                    className="neu-button-interactive px-6 py-3 rounded-2xl font-medium transition-all duration-200"
                                >
                                    <RefreshCw className="w-4 h-4 mr-2" />
                                    Refresh
                                </Button>
                            </div>
                        </div>
                    </motion.div>

                    {/* Updated Tabs - Removed Items */}
                    <div className="neu-card p-2">
                        <Tabs defaultValue="invoices" className="w-full">
                            <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 md:grid-cols-4 neu-inset rounded-2xl p-2"> {/* Changed md:grid-cols-5 to md:grid-cols-4 */}
                                <TabsTrigger 
                                    value="invoices" 
                                    className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all"
                                >
                                    <FileText className="w-4 h-4 mr-2"/>
                                    Invoices
                                </TabsTrigger>
                                <TabsTrigger 
                                    value="quotations" 
                                    className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all"
                                >
                                    <FileText className="w-4 h-4 mr-2"/>
                                    Quotations
                                </TabsTrigger>
                                <TabsTrigger 
                                    value="customers" 
                                    className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all"
                                >
                                    <Users className="w-4 h-4 mr-2"/>
                                    Customers
                                </TabsTrigger>
                                <TabsTrigger 
                                    value="payments" 
                                    className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all"
                                >
                                    <CreditCard className="w-4 h-4 mr-2"/>
                                    Payments
                                </TabsTrigger>
                                {/* Removed Credit Notes TabTrigger */}
                            </TabsList>
                            
                            <div className="mt-6">
                                <TabsContent value="invoices">
                                    <InvoiceList 
                                        invoices={data.invoices || []} 
                                        isLoading={isLoading}
                                        customers={data.customers || []} 
                                        items={data.items || []}
                                        user={data.user}
                                        companyProfile={data.companyProfile}
                                        onSelectInvoice={handleSelectInvoice} 
                                        onRefresh={handleRefresh}
                                        period={selectedPeriod}
                                    />
                                </TabsContent>
                                <TabsContent value="quotations">
                                    <QuotationList 
                                        quotations={data.quotations || []} 
                                        customers={data.customers || []} 
                                        items={data.items || []}
                                        onRefresh={handleRefresh}
                                        isLoading={isLoading}
                                        period={selectedPeriod}
                                    />
                                </TabsContent>
                                <TabsContent value="customers">
                                    <CustomersTab 
                                        customers={data.customers || []} 
                                        invoices={data.invoices || []} 
                                        transactions={data.transactions || []}
                                        onRefresh={handleRefresh}
                                        isLoading={isLoading}
                                        period={selectedPeriod}
                                    />
                                </TabsContent>
                                <TabsContent value="payments">
                                    <PaymentsTab 
                                        transactions={data.transactions || []} 
                                        invoices={data.invoices || []}
                                        customers={data.customers || []}
                                        bankAccounts={data.bankAccounts || []}
                                        onRefresh={handleRefresh}
                                        isLoading={isLoading}
                                        period={selectedPeriod}
                                    />
                                </TabsContent>
                                {/* Removed Credit Notes TabsContent */}
                            </div>
                        </Tabs>
                    </div>
                </div>
            </div>

            <AnimatePresence>
                {selectedInvoice && (
                    <InvoiceView 
                        invoice={selectedInvoice} 
                        onClose={handleCloseInvoiceView}
                        onRefresh={handleRefresh}
                        companyProfile={data.companyProfile}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}
