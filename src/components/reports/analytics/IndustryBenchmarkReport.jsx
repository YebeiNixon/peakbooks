import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { TrendingUp, TrendingDown, Target, Brain, BarChart3, Lightbulb, Globe } from 'lucide-react';
import { InvokeLLM } from '@/api/integrations';
import { motion } from 'framer-motion';

export default function IndustryBenchmarkReport({ companyProfile, invoices = [], expenses = [], customers = [] }) {
    const [benchmarkData, setBenchmarkData] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [comparisonMetrics, setComparisonMetrics] = useState({});

    useEffect(() => {
        calculateCompanyMetrics();
    }, [invoices, expenses, customers]);

    const calculateCompanyMetrics = () => {
        const totalRevenue = invoices.reduce((sum, inv) => sum + (inv.total_amount || 0), 0);
        const totalExpenses = expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
        const netProfit = totalRevenue - totalExpenses;
        const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
        
        const avgTransactionValue = invoices.length > 0 ? totalRevenue / invoices.length : 0;
        const customerCount = customers.length;
        const revenuePerCustomer = customerCount > 0 ? totalRevenue / customerCount : 0;

        setComparisonMetrics({
            totalRevenue,
            totalExpenses,
            netProfit,
            profitMargin,
            avgTransactionValue,
            customerCount,
            revenuePerCustomer,
            transactionCount: invoices.length
        });
    };

    const generateBenchmarkReport = async () => {
        setIsLoading(true);
        try {
            const industryType = companyProfile?.industry_sector || 'General Business';
            const businessSize = comparisonMetrics.totalRevenue > 10000000 ? 'Large SME' : 
                                comparisonMetrics.totalRevenue > 2000000 ? 'Medium SME' : 'Small SME';
            
            const prompt = `
            As an industry analyst specializing in Kenyan markets, provide a comprehensive benchmark analysis:

            Company Details:
            - Industry: ${industryType}
            - Size: ${businessSize}
            - Location: Kenya
            - Annual Revenue: KES ${comparisonMetrics.totalRevenue?.toLocaleString()}
            - Profit Margin: ${comparisonMetrics.profitMargin?.toFixed(1)}%
            - Customer Base: ${comparisonMetrics.customerCount} customers
            - Avg Transaction: KES ${comparisonMetrics.avgTransactionValue?.toLocaleString()}
            - Revenue per Customer: KES ${comparisonMetrics.revenuePerCustomer?.toLocaleString()}

            Provide analysis in this JSON format:
            {
              "industry_overview": "Brief overview of ${industryType} sector in Kenya",
              "benchmarks": {
                "profit_margin": {
                  "industry_average": 15.5,
                  "top_quartile": 25.0,
                  "company_performance": "above_average|average|below_average",
                  "insights": "Performance assessment"
                },
                "revenue_per_customer": {
                  "industry_average": 50000,
                  "top_quartile": 80000,
                  "company_performance": "above_average|average|below_average",
                  "insights": "Customer value assessment"
                },
                "transaction_frequency": {
                  "industry_average": 24,
                  "top_quartile": 36,
                  "company_performance": "above_average|average|below_average", 
                  "insights": "Customer engagement assessment"
                }
              },
              "market_opportunities": [
                {
                  "opportunity": "Opportunity title",
                  "description": "Detailed description",
                  "potential_impact": "high|medium|low"
                }
              ],
              "recommendations": [
                {
                  "area": "revenue|costs|efficiency|growth",
                  "recommendation": "Specific recommendation",
                  "priority": "high|medium|low",
                  "timeframe": "immediate|short_term|long_term"
                }
              ],
              "competitive_positioning": "Assessment of market position",
              "growth_potential": "Growth outlook and potential"
            }

            Focus on Kenya-specific insights and data where possible.
            `;

            const response = await InvokeLLM({
                prompt,
                add_context_from_internet: true,
                response_json_schema: {
                    type: "object",
                    properties: {
                        industry_overview: { type: "string" },
                        benchmarks: {
                            type: "object",
                            properties: {
                                profit_margin: {
                                    type: "object",
                                    properties: {
                                        industry_average: { type: "number" },
                                        top_quartile: { type: "number" },
                                        company_performance: { type: "string" },
                                        insights: { type: "string" }
                                    }
                                },
                                revenue_per_customer: {
                                    type: "object",
                                    properties: {
                                        industry_average: { type: "number" },
                                        top_quartile: { type: "number" },
                                        company_performance: { type: "string" },
                                        insights: { type: "string" }
                                    }
                                },
                                transaction_frequency: {
                                    type: "object",
                                    properties: {
                                        industry_average: { type: "number" },
                                        top_quartile: { type: "number" },
                                        company_performance: { type: "string" },
                                        insights: { type: "string" }
                                    }
                                }
                            }
                        },
                        market_opportunities: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    opportunity: { type: "string" },
                                    description: { type: "string" },
                                    potential_impact: { type: "string" }
                                }
                            }
                        },
                        recommendations: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    area: { type: "string" },
                                    recommendation: { type: "string" },
                                    priority: { type: "string" },
                                    timeframe: { type: "string" }
                                }
                            }
                        },
                        competitive_positioning: { type: "string" },
                        growth_potential: { type: "string" }
                    }
                }
            });

            setBenchmarkData(response);
        } catch (error) {
            console.error('Benchmark generation failed:', error);
            // Fallback data
            setBenchmarkData({
                industry_overview: `Analysis for ${companyProfile?.industry_sector || 'your industry'} in the Kenyan market.`,
                benchmarks: {
                    profit_margin: {
                        industry_average: 15,
                        top_quartile: 25,
                        company_performance: comparisonMetrics.profitMargin > 20 ? 'above_average' : 'average',
                        insights: 'Profit margin assessment based on industry standards.'
                    }
                },
                market_opportunities: [],
                recommendations: [],
                competitive_positioning: 'Market position analysis available.',
                growth_potential: 'Growth potential assessment available.'
            });
        } finally {
            setIsLoading(false);
        }
    };

    const getPerformanceBadge = (performance) => {
        switch (performance) {
            case 'above_average':
                return <Badge className="bg-green-100 text-green-800 border-0">Above Average</Badge>;
            case 'average':
                return <Badge className="bg-yellow-100 text-yellow-800 border-0">Average</Badge>;
            case 'below_average':
                return <Badge className="bg-red-100 text-red-800 border-0">Below Average</Badge>;
            default:
                return <Badge className="bg-gray-100 text-gray-800 border-0">-</Badge>;
        }
    };

    const getProgressValue = (companyValue, industryAverage, topQuartile) => {
        if (!industryAverage || !topQuartile) return 0;
        const range = topQuartile - industryAverage;
        const position = Math.min(Math.max((companyValue - industryAverage) / range, 0), 1);
        return position * 100;
    };

    const getPriorityColor = (priority) => {
        switch (priority) {
            case 'high': return 'text-red-600 bg-red-100';
            case 'medium': return 'text-yellow-600 bg-yellow-100';
            case 'low': return 'text-blue-600 bg-blue-100';
            default: return 'text-gray-600 bg-gray-100';
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-neu-text-primary flex items-center gap-2">
                        <Globe className="w-6 h-6 text-neu-accent" />
                        Industry Benchmarking Report
                    </h2>
                    <p className="text-neu-text-secondary">
                        Compare your performance against {companyProfile?.industry_sector || 'industry'} standards in Kenya
                    </p>
                </div>
                <Button 
                    onClick={generateBenchmarkReport}
                    disabled={isLoading}
                    className="neu-button-interactive gap-2"
                >
                    <Brain className="w-4 h-4" />
                    {isLoading ? 'Analyzing...' : 'Generate Benchmark'}
                </Button>
            </div>

            {benchmarkData && (
                <div className="space-y-6">
                    {/* Industry Overview */}
                    <Card className="neu-card">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <BarChart3 className="w-5 h-5 text-neu-accent" />
                                Industry Overview
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-neu-text-primary leading-relaxed">
                                {benchmarkData.industry_overview}
                            </p>
                        </CardContent>
                    </Card>

                    {/* Performance Benchmarks */}
                    <Card className="neu-card">
                        <CardHeader>
                            <CardTitle>Performance Benchmarks</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {Object.entries(benchmarkData.benchmarks || {}).map(([key, benchmark]) => (
                                <motion.div
                                    key={key}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="neu-inset p-4 rounded-xl"
                                >
                                    <div className="flex justify-between items-center mb-3">
                                        <h4 className="font-semibold text-neu-text-primary capitalize">
                                            {key.replace('_', ' ')}
                                        </h4>
                                        {getPerformanceBadge(benchmark.company_performance)}
                                    </div>
                                    
                                    <div className="space-y-2 mb-3">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-neu-text-secondary">Your Performance</span>
                                            <span className="font-medium">
                                                {key === 'profit_margin' ? `${comparisonMetrics.profitMargin?.toFixed(1)}%` :
                                                 key === 'revenue_per_customer' ? `KES ${comparisonMetrics.revenuePerCustomer?.toLocaleString()}` :
                                                 key === 'transaction_frequency' ? `${comparisonMetrics.transactionCount} transactions` :
                                                 'N/A'}
                                            </span>
                                        </div>
                                        <Progress 
                                            value={getProgressValue(
                                                key === 'profit_margin' ? comparisonMetrics.profitMargin :
                                                key === 'revenue_per_customer' ? comparisonMetrics.revenuePerCustomer :
                                                comparisonMetrics.transactionCount,
                                                benchmark.industry_average,
                                                benchmark.top_quartile
                                            )} 
                                            className="h-2"
                                        />
                                        <div className="flex justify-between text-xs text-neu-text-secondary">
                                            <span>Industry Avg: {benchmark.industry_average}</span>
                                            <span>Top 25%: {benchmark.top_quartile}</span>
                                        </div>
                                    </div>
                                    
                                    <p className="text-sm text-neu-text-secondary">
                                        {benchmark.insights}
                                    </p>
                                </motion.div>
                            ))}
                        </CardContent>
                    </Card>

                    {/* Market Opportunities */}
                    {benchmarkData.market_opportunities?.length > 0 && (
                        <Card className="neu-card">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Target className="w-5 h-5 text-neu-accent" />
                                    Market Opportunities
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {benchmarkData.market_opportunities.map((opportunity, index) => (
                                    <motion.div
                                        key={index}
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: index * 0.1 }}
                                        className="neu-inset p-4 rounded-xl"
                                    >
                                        <div className="flex items-start justify-between mb-2">
                                            <h4 className="font-semibold text-neu-text-primary">
                                                {opportunity.opportunity}
                                            </h4>
                                            <Badge className={`${getPriorityColor(opportunity.potential_impact)} border-0`}>
                                                {opportunity.potential_impact?.toUpperCase()} IMPACT
                                            </Badge>
                                        </div>
                                        <p className="text-sm text-neu-text-secondary">
                                            {opportunity.description}
                                        </p>
                                    </motion.div>
                                ))}
                            </CardContent>
                        </Card>
                    )}

                    {/* Recommendations */}
                    {benchmarkData.recommendations?.length > 0 && (
                        <Card className="neu-card">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Lightbulb className="w-5 h-5 text-neu-accent" />
                                    Strategic Recommendations
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {benchmarkData.recommendations.map((rec, index) => (
                                    <motion.div
                                        key={index}
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: index * 0.1 }}
                                        className="neu-inset p-4 rounded-xl"
                                    >
                                        <div className="flex items-start justify-between mb-2">
                                            <div className="flex items-center gap-2">
                                                <h4 className="font-semibold text-neu-text-primary capitalize">
                                                    {rec.area?.replace('_', ' ')}
                                                </h4>
                                                <Badge variant="outline" className="text-xs">
                                                    {rec.timeframe?.replace('_', ' ')}
                                                </Badge>
                                            </div>
                                            <Badge className={`${getPriorityColor(rec.priority)} border-0`}>
                                                {rec.priority?.toUpperCase()}
                                            </Badge>
                                        </div>
                                        <p className="text-sm text-neu-text-secondary">
                                            {rec.recommendation}
                                        </p>
                                    </motion.div>
                                ))}
                            </CardContent>
                        </Card>
                    )}

                    {/* Competitive Position & Growth Potential */}
                    <div className="grid md:grid-cols-2 gap-6">
                        <Card className="neu-card">
                            <CardHeader>
                                <CardTitle>Competitive Position</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-neu-text-primary leading-relaxed">
                                    {benchmarkData.competitive_positioning}
                                </p>
                            </CardContent>
                        </Card>

                        <Card className="neu-card">
                            <CardHeader>
                                <CardTitle>Growth Potential</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-neu-text-primary leading-relaxed">
                                    {benchmarkData.growth_potential}
                                </p>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            )}

            {!benchmarkData && !isLoading && (
                <Card className="neu-card">
                    <CardContent className="text-center py-12">
                        <Globe className="w-16 h-16 mx-auto mb-4 text-neu-text-secondary opacity-50" />
                        <h3 className="text-lg font-medium text-neu-text-primary mb-2">Industry Benchmarking</h3>
                        <p className="text-neu-text-secondary mb-4">
                            Get AI-powered insights comparing your business performance against industry standards in Kenya.
                        </p>
                        <Button onClick={generateBenchmarkReport} className="neu-button-interactive">
                            Generate Benchmark Report
                        </Button>
                    </CardContent>
                </Card>
            )}

            <Alert>
                <Brain className="h-4 w-4" />
                <AlertDescription>
                    <strong>AI-Powered Benchmarking:</strong> This analysis uses current market data and industry trends 
                    to provide relevant comparisons for Kenyan businesses in your sector.
                </AlertDescription>
            </Alert>
        </div>
    );
}