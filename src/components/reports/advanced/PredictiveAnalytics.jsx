
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Sparkles, TrendingUp, AlertTriangle } from 'lucide-react';
import { InvokeLLM } from '@/api/integrations';

/**
 * Predictive Analytics Component
 * Uses AI to predict future business performance
 */
export default function PredictiveAnalytics({ transactions, invoices, expenses }) {
    const [predictions, setPredictions] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        generatePredictions();
    }, [transactions, invoices, expenses]);

    const generatePredictions = async () => {
        try {
            // Prepare historical data for AI analysis
            const historicalData = {
                monthly_revenue: calculateMonthlyRevenue(),
                monthly_expenses: calculateMonthlyExpenses(),
                customer_acquisition: calculateCustomerGrowth(),
                seasonal_patterns: identifySeasonalPatterns()
            };

            const aiPredictions = await InvokeLLM({
                prompt: `As a financial forecasting expert, analyze this Kenyan SME's historical performance and predict the next 6 months:

HISTORICAL DATA:
${JSON.stringify(historicalData)}

Consider:
- Kenyan economic conditions
- Seasonal business patterns
- Industry trends
- Current market conditions

Provide month-by-month predictions for:
1. Revenue forecasts
2. Expense predictions
3. Cash flow projections
4. Risk factors
5. Growth opportunities

Be specific with KES amounts and confidence levels.`,
                add_context_from_internet: true,
                response_json_schema: {
                    type: "object",
                    properties: {
                        monthly_forecasts: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    month: { type: "string" },
                                    predicted_revenue: { type: "number" },
                                    predicted_expenses: { type: "number" },
                                    predicted_cash_flow: { type: "number" },
                                    confidence_level: { type: "number" }
                                }
                            }
                        },
                        risk_factors: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    risk: { type: "string" },
                                    probability: { type: "string" },
                                    impact: { type: "string" },
                                    mitigation: { type: "string" }
                                }
                            }
                        },
                        growth_opportunities: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    opportunity: { type: "string" },
                                    potential_value_kes: { type: "number" },
                                    timeline: { type: "string" },
                                    success_probability: { type: "string" }
                                }
                            }
                        }
                    }
                }
            });

            setPredictions(aiPredictions);
        } catch (error) {
            console.error('Error generating predictions:', error);
        } finally {
            setIsLoading(false);
        }
    };

    // Helper functions to calculate historical metrics
    const calculateMonthlyRevenue = () => {
        // Implementation to calculate monthly revenue from invoices
        return {};
    };

    const calculateMonthlyExpenses = () => {
        // Implementation to calculate monthly expenses
        return {};
    };

    const calculateCustomerGrowth = () => {
        // Implementation to track customer acquisition patterns
        return {};
    };

    const identifySeasonalPatterns = () => {
        // Implementation to identify seasonal business patterns
        return {};
    };

    if (isLoading || !predictions) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Sparkles className="w-5 h-5" />
                        Predictive Analytics
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="animate-pulse space-y-4">
                        <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                        <div className="h-32 bg-gray-200 rounded"></div>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-6">
            {/* Revenue Forecast Chart */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-purple-600" />
                        6-Month Revenue Forecast
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={predictions.monthly_forecasts}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="month" />
                                <YAxis tickFormatter={(value) => `KES ${value/1000}k`} />
                                <Tooltip 
                                    formatter={(value) => [`KES ${value.toLocaleString()}`, 'Predicted Revenue']}
                                />
                                <Line 
                                    type="monotone" 
                                    dataKey="predicted_revenue" 
                                    stroke="#8b5cf6" 
                                    strokeWidth={3}
                                    dot={{ fill: '#8b5cf6', strokeWidth: 2, r: 6 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </CardContent>
            </Card>

            {/* Risk Assessment */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <AlertTriangle className="w-5 h-5 text-red-600" />
                            Risk Assessment
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {predictions.risk_factors?.map((risk, index) => (
                                <div key={index} className="p-3 bg-red-50 border border-red-200 rounded-lg">
                                    <h5 className="font-semibold text-red-800">{risk.risk}</h5>
                                    <p className="text-sm text-red-700">Probability: {risk.probability}</p>
                                    <p className="text-sm text-red-700">Impact: {risk.impact}</p>
                                    <p className="text-xs text-red-600 mt-2">{risk.mitigation}</p>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-green-600" />
                            Growth Opportunities
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {predictions.growth_opportunities?.map((opportunity, index) => (
                                <div key={index} className="p-3 bg-green-50 border border-green-200 rounded-lg">
                                    <h5 className="font-semibold text-green-800">{opportunity.opportunity}</h5>
                                    <p className="text-sm text-green-700">
                                        Value: KES {opportunity.potential_value_kes?.toLocaleString()}
                                    </p>
                                    <p className="text-sm text-green-700">Timeline: {opportunity.timeline}</p>
                                    <p className="text-xs text-green-600 mt-2">
                                        Success Probability: {opportunity.success_probability}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
