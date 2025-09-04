import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
    Brain, 
    TrendingUp, 
    Target, 
    AlertTriangle, 
    DollarSign, 
    Calendar,
    BarChart3,
    Lightbulb,
    Zap
} from 'lucide-react';
import { motion } from 'framer-motion';
import { InvokeLLM } from '@/api/integrations';
import { useToast } from '@/components/ui/use-toast';

// AI Cash Flow Forecasting Component
const CashFlowForecast = ({ data, period, companyProfile }) => {
    const [forecast, setForecast] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();

    const generateForecast = async () => {
        setIsLoading(true);
        try {
            const { invoices = [], expenses = [], transactions = [] } = data || {};
            
            // Prepare data for AI analysis
            const recentInvoices = invoices.slice(-12); // Last 12 invoices
            const recentExpenses = expenses.slice(-12); // Last 12 expenses
            const monthlyRevenue = recentInvoices.reduce((sum, inv) => sum + (inv.total_amount || 0), 0);
            const monthlyExpenses = recentExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
            
            const prompt = `
            As a financial analyst, create a 6-month cash flow forecast for this Kenyan SME:

            Company: ${companyProfile?.company_name || 'Business'}
            Industry: ${companyProfile?.industry_sector || 'General'}
            
            Recent Financial Data:
            - Monthly Revenue: KES ${monthlyRevenue.toLocaleString()}
            - Monthly Expenses: KES ${monthlyExpenses.toLocaleString()}
            - Net Cash Flow: KES ${(monthlyRevenue - monthlyExpenses).toLocaleString()}
            
            Invoice Pattern: ${recentInvoices.length} invoices, avg ${(monthlyRevenue / Math.max(recentInvoices.length, 1)).toFixed(0)}
            Expense Pattern: ${recentExpenses.length} expenses, avg ${(monthlyExpenses / Math.max(recentExpenses.length, 1)).toFixed(0)}
            
            Please provide:
            1. 6-month cash flow projection with monthly breakdown
            2. Seasonal factors for Kenya
            3. Risk factors and opportunities
            4. Cash management recommendations
            5. Growth scenarios (conservative, optimistic)
            
            Format as a comprehensive business forecast.
            `;

            const response = await InvokeLLM({
                prompt,
                add_context_from_internet: true
            });

            setForecast(response);
        } catch (error) {
            console.error('Forecast generation failed:', error);
            toast({
                title: 'Forecast Error',
                description: 'Unable to generate cash flow forecast. Please try again.',
                variant: 'destructive'
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Card className="neu-card">
            <CardHeader>
                <div className="flex justify-between items-center">
                    <CardTitle className="flex items-center gap-2">
                        <TrendingUp className="w-6 h-6 text-neu-accent" />
                        AI Cash Flow Forecasting
                    </CardTitle>
                    <Button 
                        onClick={generateForecast}
                        disabled={isLoading}
                        className="neu-button-interactive"
                    >
                        {isLoading ? 'Generating...' : 'Generate Forecast'}
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                {forecast ? (
                    <div className="prose prose-sm max-w-none text-neu-text-primary whitespace-pre-wrap">
                        {forecast}
                    </div>
                ) : (
                    <div className="text-center py-12 text-neu-text-secondary">
                        <TrendingUp className="w-16 h-16 mx-auto mb-4 opacity-50" />
                        <h3 className="text-lg font-medium mb-2">AI Cash Flow Forecasting</h3>
                        <p>Generate intelligent 6-month cash flow predictions based on your business data and market trends.</p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
};

// Industry Benchmarking Component
const IndustryBenchmarking = ({ companyProfile, data }) => {
    const [benchmarkReport, setBenchmarkReport] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();

    const generateBenchmark = async () => {
        setIsLoading(true);
        try {
            const { invoices = [], expenses = [], customers = [] } = data || {};
            
            const totalRevenue = invoices.reduce((sum, inv) => sum + (inv.total_amount || 0), 0);
            const totalExpenses = expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
            const netProfit = totalRevenue - totalExpenses;
            const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
            
            const prompt = `
            As an industry analyst specializing in Kenyan markets, provide a comprehensive benchmark analysis:

            Company Profile:
            - Name: ${companyProfile?.company_name || 'Business'}
            - Industry: ${companyProfile?.industry_sector || 'General Business'}
            - Location: ${companyProfile?.city || 'Kenya'}
            
            Current Performance:
            - Annual Revenue: KES ${totalRevenue.toLocaleString()}
            - Annual Expenses: KES ${totalExpenses.toLocaleString()}
            - Profit Margin: ${profitMargin.toFixed(1)}%
            - Customer Base: ${customers.length} customers
            
            Please provide:
            1. Industry benchmarks for ${companyProfile?.industry_sector || 'this sector'} in Kenya
            2. Performance comparison (above/below average)
            3. Key success factors for this industry
            4. Market opportunities and challenges
            5. Recommended KPIs to track
            6. Growth strategies specific to Kenya market
            
            Include actual industry statistics where possible.
            `;

            const response = await InvokeLLM({
                prompt,
                add_context_from_internet: true
            });

            setBenchmarkReport(response);
        } catch (error) {
            console.error('Benchmark generation failed:', error);
            toast({
                title: 'Benchmark Error',
                description: 'Unable to generate industry benchmark. Please try again.',
                variant: 'destructive'
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Card className="neu-card">
            <CardHeader>
                <div className="flex justify-between items-center">
                    <CardTitle className="flex items-center gap-2">
                        <BarChart3 className="w-6 h-6 text-neu-accent" />
                        Industry Benchmarking
                    </CardTitle>
                    <Button 
                        onClick={generateBenchmark}
                        disabled={isLoading}
                        className="neu-button-interactive"
                    >
                        {isLoading ? 'Analyzing...' : 'Generate Benchmark'}
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                {benchmarkReport ? (
                    <div className="prose prose-sm max-w-none text-neu-text-primary whitespace-pre-wrap">
                        {benchmarkReport}
                    </div>
                ) : (
                    <div className="text-center py-12 text-neu-text-secondary">
                        <BarChart3 className="w-16 h-16 mx-auto mb-4 opacity-50" />
                        <h3 className="text-lg font-medium mb-2">Industry Benchmarking</h3>
                        <p>Compare your business performance against industry standards and competitors in Kenya.</p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
};

// Smart Business Insights Component
const SmartInsights = ({ data, companyProfile }) => {
    const [insights, setInsights] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    const generateInsights = async () => {
        setIsLoading(true);
        try {
            const { invoices = [], expenses = [], customers = [] } = data || {};
            
            // Calculate key metrics
            const totalRevenue = invoices.reduce((sum, inv) => sum + (inv.total_amount || 0), 0);
            const overdueInvoices = invoices.filter(inv => 
                inv.status !== 'paid' && inv.due_date && new Date(inv.due_date) < new Date()
            );
            
            const topCustomers = customers
                .map(customer => ({
                    ...customer,
                    totalSpent: invoices
                        .filter(inv => inv.customer_id === customer.id)
                        .reduce((sum, inv) => sum + (inv.total_amount || 0), 0)
                }))
                .sort((a, b) => b.totalSpent - a.totalSpent)
                .slice(0, 5);

            const prompt = `
            Generate 5-7 actionable business insights for this Kenyan SME:

            Business: ${companyProfile?.company_name || 'Company'}
            Sector: ${companyProfile?.industry_sector || 'General'}
            
            Key Data:
            - Total Revenue: KES ${totalRevenue.toLocaleString()}
            - Overdue Invoices: ${overdueInvoices.length}
            - Active Customers: ${customers.length}
            - Top Customer Value: KES ${topCustomers[0]?.totalSpent?.toLocaleString() || '0'}
            
            Provide insights in this JSON format:
            {
              "insights": [
                {
                  "title": "Insight Title",
                  "category": "revenue|cash_flow|customers|operations|growth",
                  "impact": "high|medium|low",
                  "description": "Detailed insight explanation",
                  "action": "Specific recommended action",
                  "timeframe": "immediate|short_term|long_term"
                }
              ]
            }
            
            Focus on practical, Kenya-specific business advice.
            `;

            const response = await InvokeLLM({
                prompt,
                response_json_schema: {
                    type: "object",
                    properties: {
                        insights: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    title: { type: "string" },
                                    category: { type: "string" },
                                    impact: { type: "string" },
                                    description: { type: "string" },
                                    action: { type: "string" },
                                    timeframe: { type: "string" }
                                }
                            }
                        }
                    }
                }
            });

            setInsights(response.insights || []);
        } catch (error) {
            console.error('Insights generation failed:', error);
            // Fallback insights
            setInsights([
                {
                    title: "Review Outstanding Invoices",
                    category: "cash_flow",
                    impact: "high",
                    description: "Monitor overdue payments to improve cash flow.",
                    action: "Follow up on overdue invoices",
                    timeframe: "immediate"
                }
            ]);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (data) {
            generateInsights();
        }
    }, [data]);

    const getCategoryIcon = (category) => {
        switch (category) {
            case 'revenue': return DollarSign;
            case 'cash_flow': return TrendingUp;
            case 'customers': return Target;
            case 'operations': return Zap;
            case 'growth': return BarChart3;
            default: return Lightbulb;
        }
    };

    const getImpactColor = (impact) => {
        switch (impact) {
            case 'high': return 'text-red-600 bg-red-100';
            case 'medium': return 'text-yellow-600 bg-yellow-100';
            case 'low': return 'text-blue-600 bg-blue-100';
            default: return 'text-gray-600 bg-gray-100';
        }
    };

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Brain className="w-6 h-6 text-neu-accent" />
                    Smart Business Insights
                </CardTitle>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <div className="space-y-4">
                        {[1,2,3].map(i => (
                            <div key={i} className="neu-inset p-4 rounded-xl animate-pulse">
                                <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
                                <div className="h-3 bg-gray-300 rounded w-full"></div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="space-y-4">
                        {insights.map((insight, index) => {
                            const IconComponent = getCategoryIcon(insight.category);
                            return (
                                <motion.div
                                    key={index}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.1 }}
                                    className="neu-inset p-4 rounded-xl"
                                >
                                    <div className="flex items-start gap-3">
                                        <div className="neu-button p-2 rounded-xl">
                                            <IconComponent className="w-4 h-4 text-neu-accent" />
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-2">
                                                <h4 className="font-semibold text-neu-text-primary">{insight.title}</h4>
                                                <Badge className={`${getImpactColor(insight.impact)} border-0 text-xs`}>
                                                    {insight.impact?.toUpperCase()}
                                                </Badge>
                                                <Badge variant="outline" className="text-xs">
                                                    {insight.timeframe?.replace('_', ' ')}
                                                </Badge>
                                            </div>
                                            <p className="text-sm text-neu-text-secondary mb-2">
                                                {insight.description}
                                            </p>
                                            <div className="neu-button px-3 py-2 rounded-xl">
                                                <p className="text-xs font-medium text-neu-accent">
                                                    💡 {insight.action}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                )}
            </CardContent>
        </Card>
    );
};

export default function IntelligenceDashboard({ data, period, companyProfile }) {
    return (
        <div className="space-y-8">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center"
            >
                <h2 className="text-2xl font-bold text-neu-text-primary mb-2">Business Intelligence</h2>
                <p className="text-neu-text-secondary">AI-powered insights to drive your business forward</p>
            </motion.div>

            <Tabs defaultValue="insights" className="w-full">
                <TabsList className="grid w-full grid-cols-3 neu-inset p-1 rounded-2xl">
                    <TabsTrigger value="insights" className="data-[state=active]:neu-button rounded-xl">
                        Smart Insights
                    </TabsTrigger>
                    <TabsTrigger value="forecast" className="data-[state=active]:neu-button rounded-xl">
                        Cash Flow Forecast
                    </TabsTrigger>
                    <TabsTrigger value="benchmark" className="data-[state=active]:neu-button rounded-xl">
                        Industry Benchmark
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="insights" className="mt-6">
                    <SmartInsights data={data} companyProfile={companyProfile} />
                </TabsContent>

                <TabsContent value="forecast" className="mt-6">
                    <CashFlowForecast data={data} period={period} companyProfile={companyProfile} />
                </TabsContent>

                <TabsContent value="benchmark" className="mt-6">
                    <IndustryBenchmarking companyProfile={companyProfile} data={data} />
                </TabsContent>
            </Tabs>

            <Alert>
                <Brain className="h-4 w-4" />
                <AlertDescription>
                    <strong>AI-Powered Intelligence:</strong> These insights are generated using advanced AI analysis 
                    of your business data combined with industry trends and Kenyan market conditions.
                </AlertDescription>
            </Alert>
        </div>
    );
}