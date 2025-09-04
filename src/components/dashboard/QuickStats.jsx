import React, { useState, useEffect } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, DollarSign, Receipt, CreditCard, Users, Minus } from 'lucide-react';
import { motion } from 'framer-motion';
import {
    subMonths,
    startOfMonth,
    endOfMonth,
    startOfYear,
    endOfYear,
    startOfQuarter,
    endOfQuarter,
    subQuarters,
    subYears,
    startOfWeek,
    endOfWeek
} from 'date-fns';
import DataService from '../services/DataService';
import { currencySymbols } from '../utils/currencyMapping';

export default function QuickStats({ invoices = [], expenses = [], customers = [], period, companyProfile }) {
    const [stats, setStats] = useState({
        totalRevenue: 0,
        totalExpenses: 0,
        netProfit: 0,
        outstandingInvoices: 0,
        totalCustomers: 0,
        growthRate: 0
    });

    useEffect(() => {
        const calculateStats = () => {
            // DEFENSIVE PROGRAMMING: Ensure arrays exist before processing
            const safeInvoices = Array.isArray(invoices) ? invoices : [];
            const safeExpenses = Array.isArray(expenses) ? expenses : [];
            const safeCustomers = Array.isArray(customers) ? customers : [];

            const now = new Date();
            let startDate, endDate;

            // Set date range based on period
            switch (period) {
                case 'this_week':
                    startDate = startOfWeek(now);
                    endDate = endOfWeek(now);
                    break;
                case 'this_month':
                    startDate = startOfMonth(now);
                    endDate = endOfMonth(now);
                    break;
                case 'last_month':
                    const lastMonthStart = startOfMonth(subMonths(now, 1));
                    startDate = lastMonthStart;
                    endDate = endOfMonth(lastMonthStart);
                    break;
                case 'this_quarter':
                    startDate = startOfQuarter(now);
                    endDate = endOfQuarter(now);
                    break;
                case 'this_year':
                    startDate = startOfYear(now);
                    endDate = endOfYear(now);
                    break;
                case 'last_year':
                    const lastYearStart = startOfYear(subYears(now, 1));
                    startDate = lastYearStart;
                    endDate = endOfYear(lastYearStart);
                    break;
                default:
                    startDate = startOfMonth(now);
                    endDate = endOfMonth(now);
            }

            // Filter data for the selected period with safe array operations
            const periodInvoices = safeInvoices.filter(invoice => {
                try {
                    const invoiceDate = new Date(invoice.invoice_date);
                    if (isNaN(invoiceDate.getTime())) return false; 
                    return invoiceDate >= startDate && invoiceDate <= endDate;
                } catch (error) {
                    console.error("Error parsing invoice date:", error);
                    return false;
                }
            });

            const periodExpenses = safeExpenses.filter(expense => {
                try {
                    const expenseDate = new Date(expense.expense_date);
                    if (isNaN(expenseDate.getTime())) return false; 
                    return expenseDate >= startDate && expenseDate <= endDate;
                } catch (error) {
                    console.error("Error parsing expense date:", error);
                    return false;
                }
            });

            // Calculate stats with safe operations
            const totalRevenue = periodInvoices.reduce((sum, invoice) => {
                return sum + (parseFloat(invoice.total_amount) || 0);
            }, 0);

            const totalExpenses = periodExpenses.reduce((sum, expense) => {
                return sum + (parseFloat(expense.amount) || 0);
            }, 0);

            const netProfit = totalRevenue - totalExpenses;

            // CRITICAL FIX: Use DataService for consistent receivables calculation
            const receivablesData = DataService.getReceivablesData ? 
                DataService.getReceivablesData(safeInvoices) : 
                { total: 0, overdue: 0, current: 0 };

            const totalCustomers = safeCustomers.length;

            // Calculate growth rate (comparing to previous period)
            let growthRate = 0;
            // ... growth rate calculation logic would go here

            setStats({
                totalRevenue: Math.round(totalRevenue),
                totalExpenses: Math.round(totalExpenses),
                netProfit: Math.round(netProfit),
                outstandingInvoices: receivablesData.total,
                totalCustomers: totalCustomers,
                growthRate: Math.round(growthRate)
            });
        };

        calculateStats();
    }, [invoices, expenses, customers, period]);

    // Format currency with comma separators
    const formatCurrency = (amount) => {
        const baseCurrency = companyProfile?.base_currency || 'KES';
        const symbol = currencySymbols[baseCurrency] || baseCurrency;
        const absValue = Math.abs(amount || 0);
        return `${symbol} ${absValue.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
    };

    const getTrendIcon = (value) => {
        if (value > 0) return { icon: TrendingUp, color: 'text-green-600' };
        if (value < 0) return { icon: TrendingDown, color: 'text-red-500' };
        return { icon: Minus, color: 'text-neu-text-secondary' };
    };

    const statCards = [
        {
            title: 'Total Revenue',
            value: stats.totalRevenue,
            icon: DollarSign,
            iconColor: 'text-green-600',
            count: 0,
            countLabel: 'invoices'
        },
        {
            title: 'Total Expenses',
            value: stats.totalExpenses,
            icon: CreditCard,
            iconColor: 'text-red-500',
            count: 0,
            countLabel: 'expenses'
        },
        {
            title: 'Net Profit',
            value: stats.netProfit,
            icon: Receipt,
            iconColor: stats.netProfit >= 0 ? 'text-blue-600' : 'text-red-500',
            isProfit: true
        },
        {
            title: 'Outstanding',
            value: stats.outstandingInvoices,
            icon: Users,
            iconColor: 'text-orange-500',
            count: stats.totalCustomers,
            countLabel: 'customers'
        }
    ];

    return (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {statCards.map((stat, index) => {
                const trendInfo = getTrendIcon(stat.value);
                const TrendIcon = trendInfo.icon;

                return (
                    <motion.div
                        key={stat.title}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="group"
                    >
                        <div className="neu-card p-6 hover-lift transition-all duration-300">
                            <div className="flex items-start justify-between">
                                <div className="space-y-3 flex-1">
                                    <p className="text-sm font-medium text-neu-text-secondary group-hover:text-neu-text-primary transition-colors">
                                        {stat.title}
                                    </p>
                                    <div className="space-y-2">
                                        <p className={`text-2xl font-bold text-neu-text-primary group-hover:scale-105 transition-transform origin-left ${
                                            stat.isProfit && stat.value < 0 ? 'text-red-500' : ''
                                        }`}>
                                            {stat.isProfit && stat.value < 0 ? '-' : ''}{formatCurrency(stat.value)}
                                        </p>
                                        {stat.count !== undefined && stat.count > 0 && (
                                            <div className="flex items-center gap-2">
                                                <div className="neu-inset text-xs px-3 py-1 rounded-full">
                                                    <span className="text-neu-text-secondary font-medium">
                                                        {stat.count} {stat.countLabel}
                                                    </span>
                                                </div>
                                                <div className={`flex items-center gap-1 ${trendInfo.color}`}>
                                                    <TrendIcon className="w-4 h-4" />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                
                                <div className="w-14 h-14 neu-button rounded-3xl flex items-center justify-center group-hover:scale-110 group-hover:-rotate-3 transition-all duration-300">
                                    <stat.icon className={`w-7 h-7 ${stat.iconColor}`} />
                                </div>
                            </div>
                        </div>
                    </motion.div>
                );
            })}

            <style jsx>{`
                .hover-lift:hover {
                    box-shadow: 
                        12px 12px 24px rgba(174, 174, 192, 0.5),
                        -12px -12px 24px rgba(255, 255, 255, 0.9);
                    transform: translateY(-2px);
                }
            `}</style>
        </div>
    );
}