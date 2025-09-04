
import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart3, RefreshCw, FileText, TrendingUp, Users, Package, Calculator, PieChart, Activity, Target } from 'lucide-react';
import { useToast } from "@/components/ui/use-toast";
import DataService from '../components/services/DataService';

// Financial Reports
import ProfitAndLoss from '../components/reports/financials/ProfitAndLoss';
import BalanceSheet from '../components/reports/financials/BalanceSheet';
import CashFlowStatement from '../components/reports/financials/CashFlowStatement';
import ComprehensiveCashFlowStatement from '../components/reports/financials/ComprehensiveCashFlowStatement';
import GeneralLedger from '../components/reports/financials/GeneralLedger';
import TrialBalance from '../components/reports/trial-balance/TrialBalance';

// Sales & Customer Reports
import AgedReceivables from '../components/reports/aged-receivables/AgedReceivables';
import SalesByCustomer from '../components/reports/sales/SalesByCustomer';
import SalesByItem from '../components/reports/sales/SalesByItem';
import CustomerProfitability from '../components/reports/analytics/CustomerProfitability';

// Expense & Supplier Reports
import AgedPayables from '../components/reports/purchases/AgedPayables';
import PurchasesBySupplier from '../components/reports/purchases/PurchasesBySupplier';
import ExpenseAnalysis from '../components/reports/purchases/ExpenseAnalysis';

// Advanced Analytics
import FinancialRatios from '../components/reports/analytics/FinancialRatios';
import AdvancedRatioAnalysis from '../components/reports/analytics/AdvancedRatioAnalysis';
import BudgetVsActual from '../components/reports/analytics/BudgetVsActual';
import TrendAnalysis from '../components/reports/analytics/TrendAnalysis';
import PredictiveAnalytics from '../components/reports/advanced/PredictiveAnalytics';
import ExecutiveDashboard from '../components/reports/advanced/ExecutiveDashboard';
import IndustryBenchmarkReport from '../components/reports/analytics/IndustryBenchmarkReport';

// Tax Reports
import VATReport from '../components/reports/tax/VATReport';
import WithholdingTaxReport from '../components/reports/tax/WithholdingTaxReport';

// Business Intelligence
import KPIDashboard from '../components/reports/analytics/KPIDashboard';
import BusinessRatios from '../components/reports/performance/BusinessRatios';

import PeriodSelector from '../components/utils/PeriodSelector';
import { Skeleton } from "@/components/ui/skeleton";

export default function ReportsPage() {
    const [data, setData] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedPeriod, setSelectedPeriod] = useState('this_year');
    const { toast } = useToast();

    const loadReportsData = useCallback(async () => {
        setIsLoading(true);
        try {
            const result = await DataService.loadReportsData();
            if (result.success) {
                setData(result);
            } else {
                throw new Error(result.message || 'Failed to load reports data');
            }
        } catch (error) {
            console.error('Error loading reports data:', error);
            toast({
                title: "Error",
                description: "Failed to load reports data. Please try again.",
                variant: "destructive"
            });
        } finally {
            setIsLoading(false);
        }
    }, [toast]); // `toast` is stable from `useToast`, but explicitly including it as per ESLint recommendation

    useEffect(() => {
        loadReportsData();
    }, [loadReportsData]); // `loadReportsData` is now stable due to `useCallback`

    const handleRefresh = () => {
        DataService.clearCache();
        loadReportsData();
    };

    if (isLoading) {
        return (
            <div className="p-6 md:p-8 space-y-8">
                <div className="flex justify-between items-center">
                    <Skeleton className="h-8 w-48" />
                    <Skeleton className="h-9 w-32" />
                </div>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {[1,2,3,4,5,6].map(i => (
                        <Card key={i} className="neu-card">
                            <CardContent className="p-6">
                                <Skeleton className="h-48 w-full" />
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-neu-base">
            <div className="p-6 md:p-8 space-y-8">
                <div className="max-w-7xl mx-auto">
                    {/* Header */}
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="neu-card p-8"
                    >
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                            <div className="flex items-center gap-4">
                                <div className="w-16 h-16 neu-button rounded-3xl flex items-center justify-center">
                                    <BarChart3 className="w-8 h-8 text-neu-accent" />
                                </div>
                                <div>
                                    <h1 className="text-4xl font-bold text-neu-text-primary">Financial Reports</h1>
                                    <p className="text-neu-text-secondary text-lg mt-2">Comprehensive business insights and analytics</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <PeriodSelector 
                                    selectedPeriod={selectedPeriod}
                                    onPeriodChange={setSelectedPeriod}
                                />
                                <Button 
                                    onClick={handleRefresh}
                                    className="neu-button-interactive px-6 py-3 rounded-2xl font-medium"
                                >
                                    <RefreshCw className="w-4 h-4 mr-2" />
                                    Refresh
                                </Button>
                            </div>
                        </div>
                    </motion.div>

                    {/* Reports Tabs */}
                    <div className="neu-card p-2">
                        <Tabs defaultValue="financial" className="w-full">
                            <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 md:grid-cols-6 neu-inset rounded-2xl p-2">
                                <TabsTrigger 
                                    value="financial" 
                                    className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all"
                                >
                                    <FileText className="w-4 h-4 mr-2"/>
                                    Financial
                                </TabsTrigger>
                                <TabsTrigger 
                                    value="sales" 
                                    className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all"
                                >
                                    <TrendingUp className="w-4 h-4 mr-2"/>
                                    Sales
                                </TabsTrigger>
                                <TabsTrigger 
                                    value="expenses" 
                                    className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all"
                                >
                                    <Package className="w-4 h-4 mr-2"/>
                                    Expenses
                                </TabsTrigger>
                                <TabsTrigger 
                                    value="analytics" 
                                    className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all"
                                >
                                    <Activity className="w-4 h-4 mr-2"/>
                                    Analytics
                                </TabsTrigger>
                                <TabsTrigger 
                                    value="tax" 
                                    className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all"
                                >
                                    <Calculator className="w-4 h-4 mr-2"/>
                                    Tax
                                </TabsTrigger>
                                <TabsTrigger 
                                    value="executive" 
                                    className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all"
                                >
                                    <Target className="w-4 h-4 mr-2"/>
                                    Executive
                                </TabsTrigger>
                            </TabsList>
                            
                            <div className="mt-6">
                                {/* Financial Reports */}
                                <TabsContent value="financial" className="space-y-6">
                                    <div className="grid gap-6 lg:grid-cols-2">
                                        <ProfitAndLoss 
                                            invoices={data?.invoices || []} 
                                            expenses={data?.expenses || []} 
                                            period={selectedPeriod}
                                        />
                                        <BalanceSheet 
                                            invoices={data?.invoices || []} 
                                            expenses={data?.expenses || []} 
                                            accounts={data?.accounts || []}
                                            period={selectedPeriod}
                                        />
                                    </div>
                                    <ComprehensiveCashFlowStatement 
                                        transactions={data?.transactions || []} 
                                        invoices={data?.invoices || []} 
                                        expenses={data?.expenses || []}
                                        period={selectedPeriod}
                                    />
                                    <div className="grid gap-6 lg:grid-cols-2">
                                        <GeneralLedger 
                                            transactions={data?.transactions || []} 
                                            accounts={data?.accounts || []}
                                            period={selectedPeriod}
                                        />
                                        <TrialBalance 
                                            transactions={data?.transactions || []} 
                                            accounts={data?.accounts || []}
                                            period={selectedPeriod}
                                        />
                                    </div>
                                </TabsContent>

                                {/* Sales Reports */}
                                <TabsContent value="sales" className="space-y-6">
                                    <div className="grid gap-6 lg:grid-cols-2">
                                        <AgedReceivables 
                                            invoices={data?.invoices || []} 
                                            customers={data?.customers || []}
                                            period={selectedPeriod}
                                        />
                                        <SalesByCustomer 
                                            invoices={data?.invoices || []} 
                                            customers={data?.customers || []}
                                            period={selectedPeriod}
                                        />
                                    </div>
                                    <div className="grid gap-6 lg:grid-cols-2">
                                        <SalesByItem 
                                            invoices={data?.invoices || []} 
                                            items={data?.items || []}
                                            period={selectedPeriod}
                                        />
                                        <CustomerProfitability 
                                            invoices={data?.invoices || []} 
                                            customers={data?.customers || []}
                                            expenses={data?.expenses || []}
                                            period={selectedPeriod}
                                        />
                                    </div>
                                </TabsContent>

                                {/* Expense Reports */}
                                <TabsContent value="expenses" className="space-y-6">
                                    <div className="grid gap-6 lg:grid-cols-2">
                                        <AgedPayables 
                                            expenses={data?.expenses || []} 
                                            suppliers={data?.suppliers || []}
                                            period={selectedPeriod}
                                        />
                                        <PurchasesBySupplier 
                                            expenses={data?.expenses || []} 
                                            suppliers={data?.suppliers || []}
                                            period={selectedPeriod}
                                        />
                                    </div>
                                    <ExpenseAnalysis 
                                        expenses={data?.expenses || []} 
                                        period={selectedPeriod}
                                    />
                                </TabsContent>

                                {/* Advanced Analytics */}
                                <TabsContent value="analytics" className="space-y-6">
                                    <div className="grid gap-6 lg:grid-cols-2">
                                        <FinancialRatios 
                                            invoices={data?.invoices || []} 
                                            expenses={data?.expenses || []} 
                                            transactions={data?.transactions || []}
                                            period={selectedPeriod}
                                        />
                                        <AdvancedRatioAnalysis 
                                            invoices={data?.invoices || []} 
                                            expenses={data?.expenses || []} 
                                            transactions={data?.transactions || []}
                                            period={selectedPeriod}
                                        />
                                    </div>
                                    <div className="grid gap-6 lg:grid-cols-2">
                                        <BudgetVsActual 
                                            invoices={data?.invoices || []} 
                                            expenses={data?.expenses || []}
                                            period={selectedPeriod}
                                        />
                                        <TrendAnalysis 
                                            invoices={data?.invoices || []} 
                                            expenses={data?.expenses || []}
                                            transactions={data?.transactions || []}
                                            period={selectedPeriod}
                                        />
                                    </div>
                                    <PredictiveAnalytics 
                                        invoices={data?.invoices || []} 
                                        expenses={data?.expenses || []}
                                        transactions={data?.transactions || []}
                                        customers={data?.customers || []}
                                        period={selectedPeriod}
                                    />
                                    <IndustryBenchmarkReport 
                                        invoices={data?.invoices || []} 
                                        expenses={data?.expenses || []}
                                        customers={data?.customers || []}
                                        period={selectedPeriod}
                                    />
                                </TabsContent>

                                {/* Tax Reports */}
                                <TabsContent value="tax" className="space-y-6">
                                    <div className="grid gap-6 lg:grid-cols-2">
                                        <VATReport 
                                            invoices={data?.invoices || []} 
                                            expenses={data?.expenses || []}
                                            period={selectedPeriod}
                                        />
                                        <WithholdingTaxReport 
                                            invoices={data?.invoices || []} 
                                            expenses={data?.expenses || []}
                                            period={selectedPeriod}
                                        />
                                    </div>
                                </TabsContent>

                                {/* Executive Dashboard */}
                                <TabsContent value="executive" className="space-y-6">
                                    <ExecutiveDashboard 
                                        invoices={data?.invoices || []} 
                                        expenses={data?.expenses || []}
                                        transactions={data?.transactions || []}
                                        customers={data?.customers || []}
                                        suppliers={data?.suppliers || []}
                                        period={selectedPeriod}
                                    />
                                    <div className="grid gap-6 lg:grid-cols-2">
                                        <KPIDashboard 
                                            invoices={data?.invoices || []} 
                                            expenses={data?.expenses || []}
                                            customers={data?.customers || []}
                                            period={selectedPeriod}
                                        />
                                        <BusinessRatios 
                                            invoices={data?.invoices || []} 
                                            expenses={data?.expenses || []}
                                            transactions={data?.transactions || []}
                                            period={selectedPeriod}
                                        />
                                    </div>
                                </TabsContent>
                            </div>
                        </Tabs>
                    </div>
                </div>
            </div>
        </div>
    );
}
