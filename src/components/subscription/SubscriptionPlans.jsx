
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, Star, Crown, Zap, Users, FileText, BarChart3, CreditCard, Shield, Smartphone, Brain, Building, Repeat } from 'lucide-react';
import { motion } from 'framer-motion';

const SUBSCRIPTION_PLANS = {
    starter: {
        id: 'starter',
        name: 'Starter Plan',
        price_monthly: 2500,
        price_annual: 25000,
        icon: Star,
        color: 'text-blue-600',
        bgColor: 'bg-blue-50',
        borderColor: 'border-blue-200',
        description: 'Perfect for small businesses getting started',
        user_limit: 6,
        features: [
            'Unlimited Invoices & Expenses',
            'Bank Reconciliation with AI Matching',
            'Customer & Supplier Management', 
            'Basic Financial Reports (P&L, Balance Sheet)',
            'Basic Dashboard Analytics',
            'Email Support',
            'Mobile App Access',
            'Up to 6 Users'
        ],
        excluded_features: [
            'Multi-branch Support',
            'VAT Reporting',
            'Payroll Management',
            'Advanced Analytics',
            'API Access',
            'Custom Branding',
            'Priority Support'
        ]
    },
    growth: {
        id: 'growth',
        name: 'Growth Plan',
        price_monthly: 5000,
        price_annual: 50000,
        icon: BarChart3,
        color: 'text-green-600',
        bgColor: 'bg-green-50',
        borderColor: 'border-green-200',
        description: 'Ideal for growing businesses with advanced needs',
        user_limit: 10,
        popular: true,
        features: [
            'Everything in Starter Plan',
            'Advanced Financial Reports (Cash Flow, Trial Balance)',
            'VAT Centre & Tax Reporting',
            'Inventory Management',
            'Purchase Orders & Quotations',
            'Credit Notes & Recurring Invoices',
            'Advanced Dashboard',
            'Phone Support',
            'Up to 10 Users'
        ],
        excluded_features: [
            'Multi-branch Support',
            'Payroll Management',
            'AI-Powered Insights',
            'eWallet Integration',
            'API Access',
            'Priority Support',
        ]
    },
    premium: {
        id: 'premium',
        name: 'Premium Plan',
        price_monthly: 10000,
        price_annual: 100000,
        icon: Crown,
        color: 'text-purple-600',
        bgColor: 'bg-purple-50',
        borderColor: 'border-purple-200',
        description: 'Complete solution for established businesses',
        user_limit: null, // Unlimited
        features: [
            'Everything in Growth Plan',
            'Multi-branch Support',
            'Full Payroll Management (Statutory)',
            'AI-Powered Business Intelligence',
            'eWallet & Digital Payments',
            'M-Pesa Integration Hub',
            'REST API Access',
            'Custom PDF Templates & Branding',
            'Advanced Analytics & Forecasting',
            'Industry Benchmarking',
            'Audit Trail & Compliance',
            'Priority Support & Account Manager',
            'Unlimited Users'
        ]
    }
};

const FEATURE_CATEGORIES = {
    core: {
        title: 'Core Accounting',
        icon: FileText,
        features: {
            invoices: { name: 'Invoices & Quotes', starter: true, growth: true, premium: true },
            expenses: { name: 'Expense Tracking', starter: true, growth: true, premium: true },
            bank_reconciliation: { name: 'Bank Reconciliation', starter: true, growth: true, premium: true },
            customers: { name: 'Customer Management', starter: true, growth: true, premium: true },
            suppliers: { name: 'Supplier Management', starter: true, growth: true, premium: true },
            basic_reports: { name: 'Basic Reports (P&L, Balance)', starter: true, growth: true, premium: true },
        }
    },
    advanced: {
        title: 'Advanced Features',
        icon: BarChart3,
        features: {
            vat_reporting: { name: 'VAT & Tax Reporting', starter: false, growth: true, premium: true },
            inventory: { name: 'Inventory Management', starter: false, growth: true, premium: true },
            advanced_reports: { name: 'Advanced Reports', starter: false, growth: true, premium: true },
        }
    },
    premium_features: {
        title: 'Premium & AI',
        icon: Brain,
        features: {
            multi_branch: { name: 'Multi-branch Support', starter: false, growth: false, premium: true },
            advanced_payroll: { name: 'Full Statutory Payroll', starter: false, growth: false, premium: true },
            ai_insights: { name: 'AI Business Intelligence', starter: false, growth: false, premium: true },
            ewallet: { name: 'eWallet Integration', starter: false, growth: false, premium: true },
            mpesa_hub: { name: 'M-Pesa Integration Hub', starter: false, growth: false, premium: true },
            api_access: { name: 'REST API Access', starter: false, growth: false, premium: true },
            custom_branding: { name: 'Custom Branding', starter: false, growth: false, premium: true },
        }
    },
    support: {
        title: 'Support & Users',
        icon: Users,
        features: {
            email_support: { name: 'Email Support', starter: true, growth: true, premium: true },
            phone_support: { name: 'Phone Support', starter: false, growth: true, premium: true },
            priority_support: { name: 'Priority Support', starter: false, growth: false, premium: true },
            account_manager: { name: 'Dedicated Account Manager', starter: false, growth: false, premium: true },
        }
    }
};

export default function SubscriptionPlans({ currentPlan, onPlanSelect, showFeatureComparison = false }) {
    const [billingCycle, setBillingCycle] = useState('monthly');
    const [showComparison, setShowComparison] = useState(showFeatureComparison);

    const formatPrice = (price) => {
        return `KES ${price.toLocaleString()}`;
    };

    const getPlanPrice = (plan) => {
        return billingCycle === 'monthly' ? plan.price_monthly : plan.price_annual;
    };

    const renderPlanCard = (planKey, plan) => (
        <motion.div
            key={planKey}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Object.keys(SUBSCRIPTION_PLANS).indexOf(planKey) * 0.1 }}
            className={`relative ${plan.popular ? 'transform scale-105 z-10' : ''}`}
        >
            {plan.popular && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <Badge className="bg-green-600 text-white px-4 py-1 font-semibold">
                        Most Popular
                    </Badge>
                </div>
            )}
            
            <Card className={`neu-card h-full ${plan.popular ? 'ring-2 ring-green-500' : ''}`}>
                <CardHeader className="text-center p-6">
                    <div className={`w-16 h-16 mx-auto rounded-full ${plan.bgColor} flex items-center justify-center mb-4`}>
                        <plan.icon className={`w-8 h-8 ${plan.color}`} />
                    </div>
                    <CardTitle className="text-2xl font-bold">{plan.name}</CardTitle>
                    <p className="text-neu-text-secondary mt-2">{plan.description}</p>
                    
                    <div className="mt-4">
                        <div className="text-3xl font-bold text-neu-text-primary">
                            {formatPrice(getPlanPrice(plan))}
                        </div>
                        <div className="text-neu-text-secondary">
                            per {billingCycle === 'monthly' ? 'month' : 'year'}
                        </div>
                        {billingCycle === 'annual' && (
                            <div className="text-green-600 text-sm font-medium">
                                Save {Math.round((1 - (plan.price_annual / (plan.price_monthly * 12))) * 100)}%
                            </div>
                        )}
                    </div>
                </CardHeader>
                
                <CardContent className="p-6 pt-0">
                    <div className="space-y-3 mb-6">
                        {plan.features.map((feature, index) => (
                            <div key={index} className="flex items-center gap-3">
                                <Check className="w-4 h-4 text-green-600 flex-shrink-0" />
                                <span className="text-sm">{feature}</span>
                            </div>
                        ))}
                    </div>
                    
                    <div className="text-center">
                        <div className="mb-4">
                            <div className="text-lg font-semibold text-neu-text-primary">
                                {plan.user_limit ? `Up to ${plan.user_limit} Users` : 'Unlimited Users'}
                            </div>
                            <div className="text-sm text-neu-text-secondary">
                                Unlimited Invoices & Expenses
                            </div>
                        </div>
                        
                        <Button
                            onClick={() => onPlanSelect && onPlanSelect(planKey)}
                            className={`w-full neu-button-interactive ${
                                currentPlan === planKey ? 'bg-green-600 text-white' : ''
                            }`}
                            disabled={currentPlan === planKey}
                        >
                            {currentPlan === planKey ? 'Current Plan' : 'Select Plan'}
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );

    return (
        <div className="space-y-8">
            {/* Billing Toggle */}
            <div className="text-center">
                <div className="inline-flex items-center gap-4 p-1 neu-inset rounded-full">
                    <Button
                        variant={billingCycle === 'monthly' ? 'default' : 'ghost'}
                        className={billingCycle === 'monthly' ? 'neu-button text-neu-accent' : 'text-neu-text-secondary'}
                        onClick={() => setBillingCycle('monthly')}
                    >
                        Monthly
                    </Button>
                    <Button
                        variant={billingCycle === 'annual' ? 'default' : 'ghost'}
                        className={billingCycle === 'annual' ? 'neu-button text-neu-accent' : 'text-neu-text-secondary'}
                        onClick={() => setBillingCycle('annual')}
                    >
                        Annual
                        <Badge className="ml-2 bg-green-600 text-white text-xs">Save 17%</Badge>
                    </Button>
                </div>
            </div>

            {/* Plans Grid */}
            <div className="grid md:grid-cols-3 gap-8">
                {Object.entries(SUBSCRIPTION_PLANS).map(([planKey, plan]) => 
                    renderPlanCard(planKey, plan)
                )}
            </div>

            {/* Feature Comparison Toggle */}
            <div className="text-center">
                <Button
                    variant="outline"
                    onClick={() => setShowComparison(!showComparison)}
                    className="neu-button"
                >
                    {showComparison ? 'Hide' : 'Show'} Detailed Feature Comparison
                </Button>
            </div>

            {/* Detailed Feature Comparison Table */}
            {showComparison && (
                <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="neu-card p-8"
                >
                    <h3 className="text-2xl font-bold text-center mb-8">Feature Comparison</h3>
                    
                    {Object.entries(FEATURE_CATEGORIES).map(([categoryKey, category]) => (
                        <div key={categoryKey} className="mb-8">
                            <h4 className="text-xl font-semibold flex items-center gap-2 mb-4 text-neu-text-primary">
                                <category.icon className="w-5 h-5" />
                                {category.title}
                            </h4>
                            
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-b border-neu-text-secondary/20">
                                            <th className="text-left p-3">Feature</th>
                                            <th className="text-center p-3">Starter</th>
                                            <th className="text-center p-3">Growth</th>
                                            <th className="text-center p-3">Premium</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {Object.entries(category.features).map(([featureKey, feature]) => (
                                            <tr key={featureKey} className="border-b border-neu-text-secondary/10">
                                                <td className="p-3 font-medium">{feature.name}</td>
                                                <td className="p-3 text-center">
                                                    {feature.starter ? (
                                                        <Check className="w-5 h-5 text-green-600 mx-auto" />
                                                    ) : (
                                                        <span className="text-neu-text-secondary">—</span>
                                                    )}
                                                </td>
                                                <td className="p-3 text-center">
                                                    {feature.growth ? (
                                                        <Check className="w-5 h-5 text-green-600 mx-auto" />
                                                    ) : (
                                                        <span className="text-neu-text-secondary">—</span>
                                                    )}
                                                </td>
                                                <td className="p-3 text-center">
                                                    {feature.premium ? (
                                                        <Check className="w-5 h-5 text-green-600 mx-auto" />
                                                    ) : (
                                                        <span className="text-neu-text-secondary">—</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ))}
                </motion.div>
            )}

            {/* FAQ or Additional Info */}
            <div className="text-center text-neu-text-secondary">
                <p className="mb-2">All plans include:</p>
                <div className="flex flex-wrap justify-center gap-4 text-sm">
                    <span>• Cloud Storage & Backup</span>
                    <span>• Mobile App Access</span>
                    <span>• Security & Encryption</span>
                    <span>• Regular Updates</span>
                </div>
            </div>
        </div>
    );
}
