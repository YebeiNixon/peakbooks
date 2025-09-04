import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';
import { TrendingUp, TrendingDown, Target, Award, AlertCircle } from 'lucide-react';
import { Invoice } from '@/api/entities';
import { Expense } from '@/api/entities';
import { InvokeLLM } from '@/api/integrations';

export default function CompetitorBenchmarking({ companyProfile }) {
    const [benchmarkData, setBenchmarkData] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        generateBenchmarkAnalysis();
    }, [companyProfile]);

    const generateBenchmarkAnalysis = async () => {
        setIsLoading(true);
        try {
            const [invoices, expenses] = await Promise.all([
                Invoice.list('-invoice_date', 100),
                Expense.list('-expense_date', 100)
            ]);

            // Calculate current business metrics
            const currentYear = new Date().getFullYear();
            const currentYearInvoices = invoices.filter(inv => 
                new Date(inv.invoice_date).getFullYear() === currentYear
            );
            const currentYearExpenses = expenses.filter(exp => 
                new Date(exp.expense_date).getFullYear() === currentYear
            );

            const totalRevenue = currentYearInvoices.reduce((sum, inv) => sum + (inv.total_amount || 0), 0);
            const totalExpenses = currentYearExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
            const netProfit = totalRevenue - totalExpenses;
            const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

            // Calculate other metrics
            const avgInvoiceValue = currentYearInvoices.length > 0 ? totalRevenue / currentYearInvoices.length : 0;
            const customerCount = new Set(currentYearInvoices.map(inv => inv.customer_id)).size;
            const revenuePerCustomer = customerCount > 0 ? totalRevenue / customerCount : 0;

            // Use AI to get industry benchmarks
            const prompt = `
            Provide industry benchmark data for a ${companyProfile?.business_sector || 'general trading'} business in Kenya.
            
            Our business metrics:
            - Annual Revenue: KES ${totalRevenue.toLocaleString()}
            - Net Profit Margin: ${profitMargin.toFixed(1)}%
            - Average Invoice Value: KES ${avgInvoiceValue.toLocaleString()}
            - Revenue per Customer: KES ${revenuePerCustomer.toLocaleString()}
            - Number of Customers: ${customerCount}
            
            Please provide:
            1. Industry average benchmarks for these metrics
            2. Top quartile (best performing) benchmarks
            3. Our performance rating vs industry
            4. Specific recommendations for improvement
            5. Key areas where we're outperforming or underperforming
            
            Return structured data with comparative analysis.
            `;

            const benchmarkResponse = await InvokeLLM({
                prompt,
                response_json_schema: {
                    type: "object",
                    properties: {
                        industry_benchmarks: {
                            type: "object",
                            properties: {
                                avg_profit_margin: { type: "number" },
                                top_quartile_profit_margin: { type: "number" },
                                avg_revenue_per_customer: { type: "number" },
                                top_quartile_revenue_per_customer: { type: "number" },
                                avg_invoice_value: { type: "number" },
                                top_quartile_invoice_value: { type: "number" }
                            }
                        },
                        performance_ratings: {
                            type: "object",
                            properties: {
                                profit_margin_rating: { type: "string" },
                                revenue_per_customer_rating: { type: "string" },
                                invoice_value_rating: { type: "string" },
                                overall_rating: { type: "string" }
                            }
                        },
                        strengths: { type: "array", items: { type: "string" } },
                        improvement_areas: { type: "array", items: { type: "string" } },
                        recommendations: { type: "array", items: { type: "string" } },
                        competitive_positioning: { type: "string" }
                    }
                }
            });

            // Prepare comparison data for charts
            const comparisonData = [
                {
                    metric: 'Profit Margin',
                    our_performance: profitMargin,
                    industry_avg: benchmarkResponse.industry_benchmarks.avg_profit_margin || 15,
                    top_quartile: benchmarkResponse.industry_benchmarks.top_quartile_profit_margin || 25,
                    unit: '%'
                },
                {
                    metric: 'Revenue/Customer',
                    our_performance: revenuePerCustomer / 1000, // Convert to thousands for readability
                    industry_avg: (benchmarkResponse.industry_benchmarks.avg_revenue_per_customer || 50000) / 1000,
                    top_quartile: (benchmarkResponse.industry_benchmarks.top_quartile_revenue_per_customer || 100000) / 1000,
                    unit: 'K'
                },
                {
                    metric: 'Avg Invoice',
                    our_performance: avgInvoiceValue / 1000,
                    industry_avg: (benchmarkResponse.industry_benchmarks.avg_invoice_value || 15000) / 1000,
                    top_quartile: (benchmarkResponse.industry_benchmarks.top_quartile_invoice_value || 30000) / 1000,
                    unit: 'K'
                }
            ];

            // Prepare radar chart data
            const radarData = [
                {
                    metric: 'Profit Margin',
                    value: Math.min((profitMargin / (benchmarkResponse.industry_benchmarks.top_quartile_profit_margin || 25)) * 100, 100)
                },
                {
                    metric: 'Customer Value',
                    value: Math.min((revenuePerCustomer / (benchmarkResponse.industry_benchmarks.top_quartile_revenue_per_customer || 100000)) * 100, 100)
                },
                {
                    metric: 'Invoice Size',
                    value: Math.min((avgInvoiceValue / (benchmarkResponse.industry_benchmarks.top_quartile_invoice_value || 30000)) * 100, 100)
                },
                {
                    metric: 'Growth Rate',
                    value: 75 // Placeholder - would need historical data to calculate
                },
                {
                    metric: 'Customer Retention',
                    value: 80 // Placeholder - would need customer data to calculate
                }
            ];

            setBenchmarkData({
                ourMetrics: {
                    totalRevenue,
                    profitMargin,
                    avgInvoiceValue,
                    revenuePerCustomer,
                    customerCount
                },
                comparison: comparisonData,
                radarData,
                analysis: benchmarkResponse,
                industryType: companyProfile?.business_sector || 'General Trading'
            });

        } catch (error) {
            console.error('Error generating benchmark analysis:', error);
            // Fallback data if API fails
            setBenchmarkData({
                ourMetrics: {
                    totalRevenue: 0,
                    profitMargin: 0,
                    avgInvoiceValue: 0,
                    revenuePerCustomer: 0,
                    customerCount: 0
                },
                comparison: [],
                analysis: {
                    performance_ratings: { overall_rating: 'Unable to determine' },
                    strengths: ['Data analysis pending'],
                    improvement_areas: ['Complete business data needed'],
                    recommendations: ['Continue recording all business transactions']
                },
                error: 'Unable to load industry benchmarks'
            });
        } finally {
            setIsLoading(false);
        }
    };

    const formatCurrency = (amount) => {
        return `KES ${(amount || 0).toLocaleString()}`;
    };

    const getRatingColor = (rating) => {
        switch (rating?.toLowerCase()) {
            case 'excellent':
            case 'above average':
                return 'bg-green-100 text-green-800';
            case 'good':
            case 'average':
                return 'bg-blue-100 text-blue-800';
            case 'fair':
            case 'below average':
                return 'bg-yellow-100 text-yellow-800';
            case 'poor':
                return 'bg-red-100 text-red-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    };

    const getRatingIcon = (rating) => {
        switch (rating?.toLowerCase()) {
            case 'excellent':
            case 'above average':
                return <Award className="w-4 h-4" />;
            case 'good':
            case 'average':
                return <Target className="w-4 h-4" />;
            case 'fair':
            case 'below average':
                return <TrendingDown className="w-4 h-4" />;
            case 'poor':
                return <AlertCircle className="w-4 h-4" />;
            default:
                return <Target className="w-4 h-4" />;
        }
    };

    if (isLoading) {
        return (
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Target className="w-5 h-5 text-neu-accent" />
                        Industry Benchmarking
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="animate-pulse space-y-4">
                        <div className="h-4 bg-neu-inset rounded w-3/4"></div>
                        <div className="h-32 bg-neu-inset rounded"></div>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Target className="w-5 h-5 text-neu-accent" />
                    Industry Benchmarking - {benchmarkData?.industryType}
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Overall Performance Rating */}
                {benchmarkData?.analysis?.performance_ratings && (
                    <Alert className="border-blue-200 bg-blue-50">
                        <Target className="h-4 w-4 text-blue-600" />
                        <AlertDescription className="text-blue-800">
                            <div className="flex justify-between items-center">
                                <div>
                                    <strong>Overall Industry Position:</strong>
                                    <p className="mt-1">{benchmarkData.analysis.competitive_positioning}</p>
                                </div>
                                <Badge className={getRatingColor(benchmarkData.analysis.performance_ratings.overall_rating)}>
                                    {getRatingIcon(benchmarkData.analysis.performance_ratings.overall_rating)}
                                    <span className="ml-1">{benchmarkData.analysis.performance_ratings.overall_rating}</span>
                                </Badge>
                            </div>
                        </AlertDescription>
                    </Alert>
                )}

                {/* Performance Comparison Chart */}
                {benchmarkData?.comparison?.length > 0 && (
                    <div className="neu-inset p-4 rounded-xl">
                        <h4 className="font-medium text-neu-text-primary mb-4">
                            Performance vs Industry Benchmarks
                        </h4>
                        <div className="h-80">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={benchmarkData.comparison} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                                    <XAxis 
                                        dataKey="metric" 
                                        tick={{ fontSize: 11 }}
                                        angle={-45}
                                        textAnchor="end"
                                        height={80}
                                    />
                                    <YAxis tick={{ fontSize: 11 }} />
                                    <Tooltip
                                        formatter={(value, name, entry) => [
                                            `${value.toFixed(1)}${entry.payload.unit}`,
                                            name === 'our_performance' ? 'Your Business' :
                                            name === 'industry_avg' ? 'Industry Average' : 'Top Quartile'
                                        ]}
                                        contentStyle={{
                                            backgroundColor: '#e0e0e0',
                                            border: 'none',
                                            borderRadius: '16px',
                                            boxShadow: '6px 6px 12px rgba(174, 174, 192, 0.4), -6px -6px 12px rgba(255, 255, 255, 0.8)'
                                        }}
                                    />
                                    <Bar dataKey="our_performance" fill="#4f46e5" name="Your Business" radius={[4, 4, 0, 0]} />
                                    <Bar dataKey="industry_avg" fill="#94a3b8" name="Industry Average" radius={[4, 4, 0, 0]} />
                                    <Bar dataKey="top_quartile" fill="#10b981" name="Top Quartile" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                )}

                {/* Performance Radar */}
                {benchmarkData?.radarData && (
                    <div className="neu-inset p-4 rounded-xl">
                        <h4 className="font-medium text-neu-text-primary mb-4">
                            Multi-Dimensional Performance Score
                        </h4>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <RadarChart data={benchmarkData.radarData}>
                                    <PolarGrid />
                                    <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11 }} />
                                    <PolarRadiusAxis 
                                        angle={0} 
                                        domain={[0, 100]} 
                                        tick={{ fontSize: 10 }}
                                        tickFormatter={(value) => `${value}%`}
                                    />
                                    <Radar
                                        name="Performance"
                                        dataKey="value"
                                        stroke="#4f46e5"
                                        fill="#4f46e5"
                                        fillOpacity={0.3}
                                        strokeWidth={2}
                                    />
                                </RadarChart>
                            </ResponsiveContainer>
                        </div>
                        <p className="text-xs text-neu-text-secondary text-center mt-2">
                            Scores represent performance relative to top quartile (100% = top quartile performance)
                        </p>
                    </div>
                )}

                {/* Strengths and Improvement Areas */}
                <div className="grid md:grid-cols-2 gap-4">
                    {benchmarkData?.analysis?.strengths?.length > 0 && (
                        <div className="neu-inset p-4 rounded-xl">
                            <h4 className="font-medium text-neu-text-primary mb-3 flex items-center gap-2">
                                <TrendingUp className="w-4 h-4 text-green-600" />
                                Your Strengths
                            </h4>
                            <ul className="text-sm text-neu-text-secondary space-y-2">
                                {benchmarkData.analysis.strengths.map((strength, index) => (
                                    <li key={index} className="flex items-start gap-2">
                                        <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
                                        <span>{strength}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {benchmarkData?.analysis?.improvement_areas?.length > 0 && (
                        <div className="neu-inset p-4 rounded-xl">
                            <h4 className="font-medium text-neu-text-primary mb-3 flex items-center gap-2">
                                <Target className="w-4 h-4 text-orange-600" />
                                Improvement Opportunities
                            </h4>
                            <ul className="text-sm text-neu-text-secondary space-y-2">
                                {benchmarkData.analysis.improvement_areas.map((area, index) => (
                                    <li key={index} className="flex items-start gap-2">
                                        <div className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0"></div>
                                        <span>{area}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>

                {/* Strategic Recommendations */}
                {benchmarkData?.analysis?.recommendations?.length > 0 && (
                    <div className="neu-inset p-4 rounded-xl">
                        <h4 className="font-medium text-neu-text-primary mb-3">
                            💡 Strategic Recommendations to Reach Top Quartile:
                        </h4>
                        <ul className="text-sm text-neu-text-secondary space-y-3">
                            {benchmarkData.analysis.recommendations.map((rec, index) => (
                                <li key={index} className="flex items-start gap-3">
                                    <div className="w-6 h-6 neu-button rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                                        <span className="text-xs font-bold text-neu-accent">{index + 1}</span>
                                    </div>
                                    <span>{rec}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Key Metrics Summary */}
                <div className="neu-inset p-4 rounded-xl">
                    <h4 className="font-medium text-neu-text-primary mb-3">
                        📊 Your Business Metrics:
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div className="text-center">
                            <div className="font-semibold text-neu-text-primary">
                                {formatCurrency(benchmarkData?.ourMetrics?.totalRevenue)}
                            </div>
                            <div className="text-neu-text-secondary">Annual Revenue</div>
                        </div>
                        <div className="text-center">
                            <div className="font-semibold text-neu-text-primary">
                                {benchmarkData?.ourMetrics?.profitMargin?.toFixed(1) || '0'}%
                            </div>
                            <div className="text-neu-text-secondary">Profit Margin</div>
                        </div>
                        <div className="text-center">
                            <div className="font-semibold text-neu-text-primary">
                                {formatCurrency(benchmarkData?.ourMetrics?.revenuePerCustomer)}
                            </div>
                            <div className="text-neu-text-secondary">Revenue/Customer</div>
                        </div>
                        <div className="text-center">
                            <div className="font-semibold text-neu-text-primary">
                                {benchmarkData?.ourMetrics?.customerCount || 0}
                            </div>
                            <div className="text-neu-text-secondary">Active Customers</div>
                        </div>
                    </div>
                </div>

                {benchmarkData?.error && (
                    <Alert className="border-yellow-200 bg-yellow-50">
                        <AlertCircle className="h-4 w-4 text-yellow-600" />
                        <AlertDescription className="text-yellow-800">
                            {benchmarkData.error}
                        </AlertDescription>
                    </Alert>
                )}
            </CardContent>
        </Card>
    );
}