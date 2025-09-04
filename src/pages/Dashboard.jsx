
import React, { useState, useEffect } from "react";
import { motion } from 'framer-motion';
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LayoutDashboard, BrainCircuit, AlertCircle, RefreshCw, Filter, Calendar, Zap, DollarSign, Users, FileText, BarChart3 } from "lucide-react";

// Import components
import DataService from '../components/services/DataService';
import QuickStats from '../components/dashboard/QuickStats';
import SalesVsExpensesChart from '../components/dashboard/SalesVsExpensesChart';
import OutstandingInvoices from '../components/dashboard/OutstandingInvoices';
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import IntelligenceDashboard from './IntelligenceDashboard';
import RecentTransactions from "../components/dashboard/RecentTransactions";
import PeakAdvisorWidget from "../components/dashboard/PeakAdvisorWidget";
import BusinessCalendar from "../components/dashboard/BusinessCalendar";
import BudgetTracker from "../components/dashboard/BudgetTracker";
import PeriodSelector from '../components/utils/PeriodSelector';

const OperationalDashboard = ({ data, period, onRefresh, user }) => {
    // CRITICAL FIX: Add defensive checks for all data properties
    const safeData = {
        invoices: Array.isArray(data?.invoices) ? data.invoices : [],
        expenses: Array.isArray(data?.expenses) ? data.expenses : [],
        customers: Array.isArray(data?.customers) ? data.customers : [],
        transactions: Array.isArray(data?.transactions) ? data.transactions : [],
        companyProfile: data?.companyProfile || null,
        branches: Array.isArray(data?.branches) ? data.branches : []
    };

    return (
        <div className="space-y-8">
            <QuickStats 
                invoices={safeData.invoices} 
                expenses={safeData.expenses} 
                customers={safeData.customers}
                period={period}
                companyProfile={data?.companyProfile} // Pass company profile for currency info
            />

            <div className="grid gap-8 lg:grid-cols-5">
                <div className="lg:col-span-3">
                    <SalesVsExpensesChart 
                        invoices={safeData.invoices} 
                        expenses={safeData.expenses}
                        period={period}
                    />
                </div>
                <div className="lg:col-span-2">
                    <OutstandingInvoices 
                        invoices={safeData.invoices}
                        period={period} 
                    />
                </div>
            </div>

            <div className="grid gap-8 lg:grid-cols-5">
                <div className="lg:col-span-4">
                    <BusinessCalendar companyProfile={safeData.companyProfile} />
                </div>
                <div className="lg:col-span-1">
                     <BudgetTracker 
                        invoices={safeData.invoices}
                        expenses={safeData.expenses}
                        period={period}
                        companyProfile={safeData.companyProfile}
                    />
                </div>
            </div>

            <div className="grid gap-8 lg:grid-cols-2 mt-8">
                <RecentTransactions 
                    transactions={safeData.transactions}
                    period={period}
                />
                <PeakAdvisorWidget
                    invoices={safeData.invoices}
                    expenses={safeData.expenses}
                    transactions={safeData.transactions}
                    customers={safeData.customers}
                    companyProfile={safeData.companyProfile}
                    period={period}
                    user={user}
                />
            </div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="neu-card p-8"
            >
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 neu-button rounded-3xl flex items-center justify-center">
                            <Zap className="w-8 h-8 text-neu-accent" />
                        </div>
                        <div>
                            <h3 className="text-2xl font-bold text-neu-text-primary mb-1">Quick Actions</h3>
                            <p className="text-neu-text-secondary">Jump into your most common tasks</p>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-4">
                        <Button className="neu-button-interactive px-6 py-3 rounded-2xl font-medium">
                            <FileText className="w-4 h-4 mr-2" />
                            New Invoice
                        </Button>
                        <Button className="neu-button-interactive px-6 py-3 rounded-2xl font-medium">
                            <DollarSign className="w-4 h-4 mr-2" />
                            Record Expense
                        </Button>
                        <Button className="neu-button-interactive px-6 py-3 rounded-2xl font-medium">
                            <Users className="w-4 h-4 mr-2" />
                            Add Customer
                        </Button>
                    </div>
                </div>
            </motion.div>
        </div>
    );
}

export default function DashboardPage() {
    const [view, setView] = useState('operational');
    const [data, setData] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedPeriod, setSelectedPeriod] = useState('this_month');

    // Extract first name from user's full name
    const getFirstName = (fullName) => {
        if (!fullName) return '';
        const firstName = fullName.split(' ')[0];
        return firstName || '';
    };

    const loadData = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const result = await DataService.loadDashboardData();
            if (result.success) {
                setData(result);
            } else {
                setError(result.error?.message || "An unknown error occurred.");
            }
        } catch (err) {
            console.error('Error loading dashboard data:', err);
            setError(err.message || "Failed to load dashboard data");
        }
        setIsLoading(false);
    };

    useEffect(() => {
        loadData();
    }, []);

    if (isLoading) {
        return (
            <div className="p-6 md:p-8 space-y-8">
                {/* Simplified loading skeleton */}
                <div className="neu-inset h-8 w-80 animate-pulse rounded-2xl mb-8"></div>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                    {[1,2,3,4].map(i => <div key={i} className="neu-card p-6 h-32 animate-pulse"></div>)}
                </div>
                <div className="neu-card h-96 animate-pulse"></div>
            </div>
        );
    }
    
    if (error) {
        return (
            <div className="flex items-center justify-center p-6">
                 <div className="neu-card p-8 text-center max-w-lg">
                    <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                    <h2 className="text-xl font-bold text-neu-text-primary mb-2">Dashboard Error</h2>
                    <p className="text-neu-text-secondary mb-6">{error}</p>
                    <Button onClick={loadData} className="neu-button-interactive">
                        <RefreshCw className="w-4 h-4 mr-2" />
                        Retry
                    </Button>
                </div>
            </div>
        );
    }

    // CRITICAL UI FIX: Updated welcome header
    const firstName = getFirstName(data?.user?.full_name);

    return (
        <div className="min-h-screen bg-neu-base p-6">
            <div className="max-w-7xl mx-auto space-y-6">
                {/* Welcome Header */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex justify-between items-center"
                >
                    <div>
                        <h1 className="text-3xl font-bold text-neu-text-primary">
                            {firstName ? `Welcome, ${firstName}` : "Dashboard"}
                        </h1>
                        <p className="text-neu-text-secondary mt-1">
                            Here's your business snapshot for today.
                        </p>
                    </div>
                    <PeriodSelector 
                        selectedPeriod={selectedPeriod}
                        onPeriodChange={setSelectedPeriod}
                    />
                </motion.div>

                <div className="flex justify-center">
                    <Tabs value={view} onValueChange={setView} className="w-auto">
                        <TabsList className="neu-inset p-2 rounded-full">
                            <TabsTrigger value="operational" className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-full px-6 py-2 transition-all">
                                <LayoutDashboard className="w-4 h-4 mr-2" />
                                Operational
                            </TabsTrigger>
                            <TabsTrigger value="intelligence" className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-full px-6 py-2 transition-all">
                                <BrainCircuit className="w-4 h-4 mr-2" />
                                Intelligence
                            </TabsTrigger>
                        </TabsList>
                    </Tabs>
                </div>

                {view === 'operational' ? (
                    <OperationalDashboard data={data} period={selectedPeriod} onRefresh={loadData} user={data?.user} />
                ) : (
                    <IntelligenceDashboard 
                        data={data}
                        period={selectedPeriod}
                        companyProfile={data?.companyProfile}
                    />
                )}
            </div>
            <style jsx global>{`
                .bg-neu-base { background-color: #e0e0e0; }
                .text-neu-text-primary { color: #2c2c2c; }
                .text-neu-text-secondary { color: #6b7280; }
                .text-neu-accent { color: #4f46e5; }
                .neu-card { background: #e0e0e0; border-radius: 24px; box-shadow: 9px 9px 18px rgba(174, 174, 192, 0.4), -9px -9px 18px rgba(255, 255, 255, 0.8); border: none; }
                .neu-button { background: #e0e0e0; border-radius: 16px; box-shadow: 6px 6px 12px rgba(174, 174, 192, 0.4), -6px -6px 12px rgba(255, 255, 255, 0.8); border: none; color: #2c2c2c; }
                .neu-button-interactive { background: #e0e0e0; border-radius: 16px; box-shadow: 6px 6px 12px rgba(174, 174, 192, 0.4), -6px -6px 12px rgba(255, 255, 255, 0.8); border: none; color: #2c2c2c; transition: all 0.2s ease-in-out; }
                .neu-button-interactive:hover { box-shadow: 8px 8px 16px rgba(174, 174, 192, 0.5), -8px -8px 16px rgba(255, 255, 255, 0.9); transform: translateY(-1px); }
                .neu-button-interactive:active { box-shadow: inset 3px 3px 6px rgba(174, 174, 192, 0.3), inset -3px -3px 6px rgba(255, 255, 255, 0.7); transform: translateY(0); }
                .neu-inset { background: #e0e0e0; box-shadow: inset 4px 4px 8px rgba(174, 174, 192, 0.3), inset -4px -4px 8px rgba(255, 255, 255, 0.7); border: none; }
            `}</style>
        </div>
    );
}
