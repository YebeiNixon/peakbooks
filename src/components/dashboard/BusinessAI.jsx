import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { TrendingUp, AlertTriangle, CheckCircle, Lightbulb, ArrowRight, Sparkles, Target, DollarSign, Brain } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// This component contains the logic previously in PeakAdvisorWidget
export default function BusinessAI({ invoices = [], expenses = [], transactions = [], customers = [], period = 'this_month' }) {
    const [currentInsight, setCurrentInsight] = useState(0);
    const [insights, setInsights] = useState([]);

    useEffect(() => {
        const generateInsights = () => {
            const newInsights = [];

            const totalRevenue = invoices.reduce((sum, inv) => sum + (inv.total_amount || 0), 0);
            const paidInvoices = invoices.filter(inv => inv.status === 'paid');
            
            if (invoices.length > 0) {
                const collectionRate = (paidInvoices.length / invoices.length) * 100;
                if (collectionRate < 80) {
                    newInsights.push({
                        type: 'warning',
                        title: 'Collection Rate Alert',
                        message: `Your collection rate is ${collectionRate.toFixed(1)}%. Consider following up on overdue invoices.`,
                        action: 'View Overdue Invoices',
                        icon: AlertTriangle,
                        color: 'text-orange-500'
                    });
                }
            }

            const totalExpenses = expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
            if (totalRevenue > 0 && totalExpenses > 0) {
                const profitMargin = ((totalRevenue - totalExpenses) / totalRevenue) * 100;
                if (profitMargin > 20) {
                     newInsights.push({
                        type: 'success',
                        title: 'Strong Profit Margins',
                        message: `Your profit margin is ${profitMargin.toFixed(1)}%. Healthy performance!`,
                        action: 'View P&L Statement',
                        icon: TrendingUp,
                        color: 'text-blue-600'
                    });
                } else if (profitMargin < 5) {
                    newInsights.push({
                        type: 'warning',
                        title: 'Margin Improvement Needed',
                        message: `Your profit margin is ${profitMargin.toFixed(1)}%. Review expenses or pricing.`,
                        action: 'Analyze Expenses',
                        icon: Target,
                        color: 'text-red-500'
                    });
                }
            }

            if (customers.length > 0 && totalRevenue > 0) {
                const avgRevenuePerCustomer = totalRevenue / customers.length;
                newInsights.push({
                    type: 'insight',
                    title: 'Customer Value Analysis',
                    message: `Avg. revenue per customer is KES ${avgRevenuePerCustomer.toLocaleString()}. Focus on high-value clients.`,
                    action: 'Customer Analysis',
                    icon: DollarSign,
                    color: 'text-purple-600'
                });
            }

            newInsights.push({
                type: 'opportunity',
                title: 'Growth Opportunity',
                message: 'Automate invoice reminders to reduce collection time and improve your cash flow.',
                action: 'Setup Automation',
                icon: Lightbulb,
                color: 'text-cyan-600'
            });

            if (newInsights.length === 0) {
                newInsights.push({
                    type: 'welcome',
                    title: 'Welcome to PeakAdvisor!',
                    message: 'Start by creating invoices and recording expenses to unlock personalized business insights.',
                    action: 'Get Started',
                    icon: Brain,
                    color: 'text-neu-accent'
                });
            }

            setInsights(newInsights);
        };

        generateInsights();
    }, [invoices, expenses, transactions, customers, period]);

    useEffect(() => {
        if (insights.length > 1) {
            const timer = setInterval(() => {
                setCurrentInsight((prev) => (prev + 1) % insights.length);
            }, 8000);
            return () => clearInterval(timer);
        }
    }, [insights.length]);

    if (!insights.length) return null;

    const insight = insights[currentInsight];
    const IconComponent = insight.icon;

    return (
        <div className="space-y-4">
             {insights.length > 1 && (
                <div className="flex gap-1 justify-center">
                    {insights.map((_, index) => (
                        <button
                            key={index}
                            onClick={() => setCurrentInsight(index)}
                            className={`w-2 h-2 rounded-full transition-all duration-300 ${
                                index === currentInsight 
                                    ? 'neu-button w-6' 
                                    : 'neu-inset hover:neu-button'
                            }`}
                        />
                    ))}
                </div>
            )}
            <AnimatePresence mode="wait">
                <motion.div
                    key={currentInsight}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                    className="space-y-4"
                >
                    <div className="flex items-start gap-3">
                        <div className="w-12 h-12 neu-button rounded-2xl flex items-center justify-center flex-shrink-0">
                            <IconComponent className={`w-6 h-6 ${insight.color}`} />
                        </div>
                        <div className="space-y-2">
                            <h3 className="font-bold text-neu-text-primary">{insight.title}</h3>
                            <p className="text-sm text-neu-text-secondary leading-relaxed">{insight.message}</p>
                        </div>
                    </div>
                    
                    <Button className="neu-button-interactive w-full py-3 rounded-2xl font-medium transition-all duration-200 group">
                        <Sparkles className="w-4 h-4 mr-2 group-hover:animate-spin" />
                        {insight.action}
                        <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                    </Button>
                </motion.div>
            </AnimatePresence>
        </div>
    );
}