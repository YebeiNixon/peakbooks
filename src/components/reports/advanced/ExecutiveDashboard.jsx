import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, Users, DollarSign, Target } from 'lucide-react';

/**
 * Executive Dashboard - C-Suite Level Insights
 * Provides high-level strategic insights for business leaders
 */
export default function ExecutiveDashboard({ data }) {
    return (
        <div className="executive-dashboard space-y-6">
            {/* KPI Summary */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
                    <CardHeader className="pb-2">
                        <CardTitle className="flex items-center gap-2">
                            <DollarSign className="w-5 h-5" />
                            Revenue Growth
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">+23.5%</div>
                        <p className="text-blue-100 text-sm">vs last quarter</p>
                    </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
                    <CardHeader className="pb-2">
                        <CardTitle className="flex items-center gap-2">
                            <TrendingUp className="w-5 h-5" />
                            Profit Margin
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">32.1%</div>
                        <p className="text-green-100 text-sm">Healthy margin</p>
                    </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white">
                    <CardHeader className="pb-2">
                        <CardTitle className="flex items-center gap-2">
                            <Users className="w-5 h-5" />
                            Customer Growth
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">+15</div>
                        <p className="text-purple-100 text-sm">New customers</p>
                    </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white">
                    <CardHeader className="pb-2">
                        <CardTitle className="flex items-center gap-2">
                            <Target className="w-5 h-5" />
                            Goal Progress
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">87%</div>
                        <p className="text-orange-100 text-sm">Of annual target</p>
                    </CardContent>
                </Card>
            </div>

            {/* Strategic Insights */}
            <Card>
                <CardHeader>
                    <CardTitle>Strategic Insights & Recommendations</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                            <h4 className="font-semibold text-green-800">Growth Opportunity</h4>
                            <p className="text-green-700">Your top 3 customers generate 60% of revenue. Consider expanding services to similar prospects.</p>
                            <p className="text-sm text-green-600 mt-2">Potential impact: +KES 2.1M annually</p>
                        </div>

                        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                            <h4 className="font-semibold text-blue-800">Operational Efficiency</h4>
                            <p className="text-blue-700">Automating invoice follow-ups could reduce collection time by 12 days.</p>
                            <p className="text-sm text-blue-600 mt-2">Cash flow improvement: +KES 850K</p>
                        </div>

                        <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
                            <h4 className="font-semibold text-orange-800">Risk Management</h4>
                            <p className="text-orange-700">2 customers account for 45% of receivables. Consider diversification.</p>
                            <p className="text-sm text-orange-600 mt-2">Risk level: Medium</p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}