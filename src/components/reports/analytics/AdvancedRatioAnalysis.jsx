import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { TrendingUp, TrendingDown, Target, Brain, Info } from 'lucide-react';
import { InvokeLLM } from '@/api/integrations';
import { motion } from 'framer-motion';

export default function AdvancedRatioAnalysis({ accounts = [], invoices = [], expenses = [] }) {
    const [ratios, setRatios] = useState({});
    const [aiInsights, setAiInsights] = useState('');
    const [isLoadingInsights, setIsLoadingInsights] = useState(false);

    // Calculate all financial ratios
    useEffect(() => {
        calculateRatios();
    }, [accounts, invoices, expenses]);

    const calculateRatios = () => {
        // Helper functions
        const getSubtypeTotal = (subtype) => {
            return accounts
                .filter(acc => acc.account_subtype === subtype)
                .reduce((sum, acc) => sum + (acc.balance || 0), 0);
        };

        // Balance Sheet Items
        const currentAssets = getSubtypeTotal('current_asset');
        const totalAssets = getSubtypeTotal('current_asset') + getSubtypeTotal('non_current_asset');
        const currentLiabilities = getSubtypeTotal('current_liability');
        const totalLiabilities = getSubtypeTotal('current_liability') + getSubtypeTotal('non_current_liability');
        const totalEquity = getSubtypeTotal('share_capital') + getSubtypeTotal('retained_earnings');
        const inventory = getSubtypeTotal('inventory');
        const cash = getSubtypeTotal('cash');

        // Income Statement Items
        const totalRevenue = invoices.reduce((sum, inv) => sum + (inv.total_amount || 0), 0);
        const totalExpenses = expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
        const netIncome = totalRevenue - totalExpenses;
        const costOfGoodsSold = expenses
            .filter(exp => exp.category === 'cost_of_sales')
            .reduce((sum, exp) => sum + (exp.amount || 0), 0);

        // Calculate ratios
        const calculatedRatios = {
            // Liquidity Ratios
            currentRatio: {
                value: currentLiabilities > 0 ? currentAssets / currentLiabilities : 0,
                benchmark: { good: 2.0, acceptable: 1.5, poor: 1.0 },
                category: 'liquidity',
                name: 'Current Ratio',
                description: 'Measures ability to pay short-term debts with short-term assets',
                formula: 'Current Assets ÷ Current Liabilities',
                interpretation: 'Higher is better. Shows liquidity strength.'
            },
            quickRatio: {
                value: currentLiabilities > 0 ? (currentAssets - inventory) / currentLiabilities : 0,
                benchmark: { good: 1.5, acceptable: 1.0, poor: 0.5 },
                category: 'liquidity',
                name: 'Quick Ratio (Acid Test)',
                description: 'Measures ability to pay short-term debts without selling inventory',
                formula: '(Current Assets - Inventory) ÷ Current Liabilities',
                interpretation: 'Higher is better. More conservative liquidity measure.'
            },
            cashRatio: {
                value: currentLiabilities > 0 ? cash / currentLiabilities : 0,
                benchmark: { good: 0.5, acceptable: 0.2, poor: 0.1 },
                category: 'liquidity',
                name: 'Cash Ratio',
                description: 'Most conservative liquidity ratio using only cash',
                formula: 'Cash ÷ Current Liabilities',
                interpretation: 'Higher is better. Shows immediate liquidity.'
            },

            // Profitability Ratios
            grossProfitMargin: {
                value: totalRevenue > 0 ? ((totalRevenue - costOfGoodsSold) / totalRevenue) * 100 : 0,
                benchmark: { good: 40, acceptable: 25, poor: 15 },
                category: 'profitability',
                name: 'Gross Profit Margin',
                description: 'Percentage of revenue remaining after cost of goods sold',
                formula: '((Revenue - COGS) ÷ Revenue) × 100',
                interpretation: 'Higher is better. Shows pricing power and efficiency.'
            },
            netProfitMargin: {
                value: totalRevenue > 0 ? (netIncome / totalRevenue) * 100 : 0,
                benchmark: { good: 15, acceptable: 10, poor: 5 },
                category: 'profitability',
                name: 'Net Profit Margin',
                description: 'Percentage of revenue that becomes profit',
                formula: '(Net Income ÷ Revenue) × 100',
                interpretation: 'Higher is better. Shows overall profitability.'
            },
            returnOnAssets: {
                value: totalAssets > 0 ? (netIncome / totalAssets) * 100 : 0,
                benchmark: { good: 15, acceptable: 10, poor: 5 },
                category: 'profitability',
                name: 'Return on Assets (ROA)',
                description: 'How efficiently assets generate profit',
                formula: '(Net Income ÷ Total Assets) × 100',
                interpretation: 'Higher is better. Shows asset utilization efficiency.'
            },
            returnOnEquity: {
                value: totalEquity > 0 ? (netIncome / totalEquity) * 100 : 0,
                benchmark: { good: 20, acceptable: 15, poor: 10 },
                category: 'profitability',
                name: 'Return on Equity (ROE)',
                description: 'Return generated on shareholder equity',
                formula: '(Net Income ÷ Total Equity) × 100',
                interpretation: 'Higher is better. Shows shareholder value creation.'
            },

            // Leverage Ratios
            debtToEquity: {
                value: totalEquity > 0 ? totalLiabilities / totalEquity : 0,
                benchmark: { good: 0.5, acceptable: 1.0, poor: 2.0 },
                category: 'leverage',
                name: 'Debt-to-Equity Ratio',
                description: 'Amount of debt relative to equity',
                formula: 'Total Liabilities ÷ Total Equity',
                interpretation: 'Lower is generally better. Shows financial leverage.'
            },
            debtRatio: {
                value: totalAssets > 0 ? (totalLiabilities / totalAssets) * 100 : 0,
                benchmark: { good: 30, acceptable: 50, poor: 70 },
                category: 'leverage',
                name: 'Debt Ratio',
                description: 'Percentage of assets financed by debt',
                formula: '(Total Liabilities ÷ Total Assets) × 100',
                interpretation: 'Lower is generally better. Shows financial risk.'
            },

            // Efficiency Ratios
            assetTurnover: {
                value: totalAssets > 0 ? totalRevenue / totalAssets : 0,
                benchmark: { good: 2.0, acceptable: 1.0, poor: 0.5 },
                category: 'efficiency',
                name: 'Asset Turnover Ratio',
                description: 'How efficiently assets generate revenue',
                formula: 'Revenue ÷ Total Assets',
                interpretation: 'Higher is better. Shows asset productivity.'
            }
        };

        setRatios(calculatedRatios);
    };

    const generateAIInsights = async () => {
        setIsLoadingInsights(true);
        try {
            const ratioData = Object.entries(ratios).map(([key, ratio]) => ({
                name: ratio.name,
                value: ratio.value,
                category: ratio.category,
                benchmark: ratio.benchmark
            }));

            const prompt = `
            As a financial analyst, analyze these financial ratios for a Kenyan SME and provide actionable insights:
            
            ${JSON.stringify(ratioData, null, 2)}
            
            Please provide:
            1. Overall financial health assessment
            2. Key strengths and weaknesses
            3. Industry context for Kenya
            4. Specific recommendations for improvement
            5. Red flags or areas of concern
            
            Keep the analysis practical and actionable for a business owner.
            `;

            const response = await InvokeLLM({
                prompt,
                add_context_from_internet: false
            });

            setAiInsights(response);
        } catch (error) {
            console.error('Failed to generate AI insights:', error);
            setAiInsights('Unable to generate AI insights at this time. Please try again later.');
        } finally {
            setIsLoadingInsights(false);
        }
    };

    const getRatioStatus = (ratio) => {
        const { value, benchmark } = ratio;
        if (ratio.category === 'leverage') {
            // For leverage ratios, lower is better
            if (value <= benchmark.good) return 'good';
            if (value <= benchmark.acceptable) return 'acceptable';
            return 'poor';
        } else {
            // For other ratios, higher is better
            if (value >= benchmark.good) return 'good';
            if (value >= benchmark.acceptable) return 'acceptable';
            return 'poor';
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'good': return 'text-green-600 bg-green-100';
            case 'acceptable': return 'text-yellow-600 bg-yellow-100';
            case 'poor': return 'text-red-600 bg-red-100';
            default: return 'text-gray-600 bg-gray-100';
        }
    };

    const RatioCard = ({ ratioKey, ratio }) => {
        const status = getRatioStatus(ratio);
        const displayValue = ratio.category === 'profitability' || ratio.category === 'leverage' 
            ? `${ratio.value.toFixed(2)}${ratio.name.includes('Margin') || ratio.name.includes('ROA') || ratio.name.includes('ROE') ? '%' : ''}`
            : ratio.value.toFixed(2);

        return (
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                <Card className="neu-card h-full">
                    <CardHeader className="pb-3">
                        <div className="flex justify-between items-start">
                            <CardTitle className="text-sm font-medium">{ratio.name}</CardTitle>
                            <Badge className={`${getStatusColor(status)} border-0`}>
                                {status.toUpperCase()}
                            </Badge>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div className="text-2xl font-bold text-neu-text-primary">{displayValue}</div>
                        
                        <div className="space-y-2">
                            <div className="text-xs text-neu-text-secondary">
                                <strong>Formula:</strong> {ratio.formula}
                            </div>
                            <div className="text-xs text-neu-text-secondary">
                                {ratio.description}
                            </div>
                            <div className="text-xs text-neu-accent font-medium">
                                💡 {ratio.interpretation}
                            </div>
                        </div>

                        {/* Benchmark Progress */}
                        <div className="space-y-1">
                            <div className="flex justify-between text-xs text-neu-text-secondary">
                                <span>Benchmark</span>
                                <span>{ratio.category === 'leverage' ? 'Lower is Better' : 'Higher is Better'}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                                <span className="text-red-600">Poor: {ratio.benchmark.poor}</span>
                                <span className="text-yellow-600">OK: {ratio.benchmark.acceptable}</span>
                                <span className="text-green-600">Good: {ratio.benchmark.good}</span>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </motion.div>
        );
    };

    const groupedRatios = Object.entries(ratios).reduce((acc, [key, ratio]) => {
        if (!acc[ratio.category]) acc[ratio.category] = [];
        acc[ratio.category].push([key, ratio]);
        return acc;
    }, {});

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-neu-text-primary">Advanced Ratio Analysis</h2>
                    <p className="text-neu-text-secondary">Comprehensive financial health assessment with AI insights</p>
                </div>
                <Button 
                    onClick={generateAIInsights}
                    disabled={isLoadingInsights}
                    className="neu-button-interactive gap-2"
                >
                    <Brain className="w-4 h-4" />
                    {isLoadingInsights ? 'Analyzing...' : 'Get AI Insights'}
                </Button>
            </div>

            <Tabs defaultValue="liquidity" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="liquidity">Liquidity</TabsTrigger>
                    <TabsTrigger value="profitability">Profitability</TabsTrigger>
                    <TabsTrigger value="leverage">Leverage</TabsTrigger>
                    <TabsTrigger value="efficiency">Efficiency</TabsTrigger>
                </TabsList>

                {Object.entries(groupedRatios).map(([category, categoryRatios]) => (
                    <TabsContent key={category} value={category} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {categoryRatios.map(([key, ratio]) => (
                                <RatioCard key={key} ratioKey={key} ratio={ratio} />
                            ))}
                        </div>
                    </TabsContent>
                ))}
            </Tabs>

            {/* AI Insights Section */}
            {aiInsights && (
                <Card className="neu-card">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Brain className="w-5 h-5 text-neu-accent" />
                            AI Financial Analysis
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="prose prose-sm max-w-none text-neu-text-primary whitespace-pre-wrap">
                            {aiInsights}
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Educational Alert */}
            <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                    <strong>Understanding Financial Ratios:</strong> These ratios help you understand your business's financial health. 
                    Green indicates good performance, yellow is acceptable, and red suggests areas needing attention. 
                    Compare your ratios with industry benchmarks and track trends over time for the best insights.
                </AlertDescription>
            </Alert>
        </div>
    );
}