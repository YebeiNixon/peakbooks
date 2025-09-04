import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Lightbulb, AlertTriangle, TrendingUp, TrendingDown } from 'lucide-react';
import { motion } from 'framer-motion';

const insightIcons = {
    info: <Lightbulb className="h-5 w-5 text-blue-500" />,
    warning: <AlertTriangle className="h-5 w-5 text-orange-500" />,
    positive: <TrendingUp className="h-5 w-5 text-green-500" />,
    negative: <TrendingDown className="h-5 w-5 text-red-500" />,
};

export default function ForecastInsights({ insights, isLoading }) {
    return (
        <Card className="neu-card h-full">
            <CardHeader>
                <CardTitle>AI-Powered Insights</CardTitle>
                <CardDescription>Actionable advice based on your cash flow forecast.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {isLoading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                        <Skeleton key={i} className="h-20 w-full neu-inset" />
                    ))
                ) : insights.length > 0 ? (
                    insights.map((insight, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.15 }}
                            className="neu-card p-4"
                        >
                            <div className="flex items-start gap-4">
                                <div className="neu-button p-3 rounded-full">
                                    {insightIcons[insight.type] || <Lightbulb />}
                                </div>
                                <div>
                                    <h4 className="font-semibold text-neu-text-primary">{insight.title}</h4>
                                    <p className="text-sm text-neu-text-secondary">{insight.message}</p>
                                </div>
                            </div>
                        </motion.div>
                    ))
                ) : (
                    <div className="text-center text-neu-text-secondary py-10 neu-inset rounded-2xl">
                        <Lightbulb className="mx-auto h-8 w-8 mb-2" />
                        <p>Not enough data to generate insights.</p>
                        <p className="text-xs">Keep recording transactions to enable forecasting.</p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}