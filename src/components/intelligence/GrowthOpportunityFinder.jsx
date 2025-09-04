
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { TrendingUp, Users, Package, DollarSign, Clock, Star, ArrowRight } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { Invoice } from '@/api/entities';
import { Customer } from '@/api/entities';
import { Item } from '@/api/entities';
import { InvokeLLM } from '@/api/integrations';

export default function GrowthOpportunityFinder({ companyProfile }) {
    const [opportunities, setOpportunities] = useState([]);
    const [customerInsights, setCustomerInsights] = useState([]);
    const [productInsights, setProductInsights] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const { toast } = useToast();

    useEffect(() => {
        analyzeGrowthOpportunities();
    }, []);

    const analyzeGrowthOpportunities = async () => {
        setIsLoading(true);
        try {
            const [invoices, customers, items] = await Promise.all([
                Invoice.list('-invoice_date', 200),
                Customer.list(),
                Item.list()
            ]);

            // Analyze customer behavior patterns
            const customerAnalysis = analyzeCustomerPatterns(invoices, customers);
            const productAnalysis = analyzeProductPerformance(invoices, items);

            // Use AI to identify growth opportunities
            const prompt = `
            Analyze this business data to identify specific growth opportunities:

            Customer Analysis:
            ${JSON.stringify(customerAnalysis)}

            Product Analysis:
            ${JSON.stringify(productAnalysis)}

            Business Sector: ${companyProfile?.business_sector}
            
            Based on this data, identify:
            1. Customer re-engagement opportunities (customers who haven't ordered recently)
            2. Upselling opportunities (customers buying low volumes of high-margin items)
            3. Cross-selling opportunities (customers buying limited product categories)
            4. Seasonal opportunities based on purchase patterns
            5. Market expansion opportunities
            6. Product development opportunities

            For each opportunity, provide:
            - Specific customer/product names where relevant
            - Estimated revenue potential
            - Difficulty level (Easy/Medium/Hard)
            - Timeline for implementation
            - Specific action steps
            `;

            const aiResponse = await InvokeLLM({
                prompt,
                response_json_schema: {
                    type: "object",
                    properties: {
                        opportunities: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    type: { type: "string" },
                                    title: { type: "string" },
                                    description: { type: "string" },
                                    potential_revenue: { type: "number" },
                                    difficulty: { type: "string", enum: ["Easy", "Medium", "Hard"] },
                                    timeline: { type: "string" },
                                    action_steps: { type: "array", items: { type: "string" } },
                                    priority: { type: "string", enum: ["High", "Medium", "Low"] },
                                    customers_affected: { type: "array", items: { type: "string" } },
                                    products_affected: { type: "array", items: { type: "string" } }
                                }
                            }
                        },
                        customer_insights: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    customer_name: { type: "string" },
                                    insight_type: { type: "string" },
                                    message: { type: "string" },
                                    action_suggestion: { type: "string" },
                                    potential_value: { type: "number" }
                                }
                            }
                        },
                        product_insights: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    product_name: { type: "string" },
                                    insight_type: { type: "string" },
                                    message: { type: "string" },
                                    action_suggestion: { type: "string" },
                                    potential_impact: { type: "string" }
                                }
                            }
                        }
                    }
                }
            });

            setOpportunities(aiResponse.opportunities || []);
            setCustomerInsights(aiResponse.customer_insights || []);
            setProductInsights(aiResponse.product_insights || []);

        } catch (error) {
            console.error('Error analyzing growth opportunities:', error);
            toast({
                title: "Analysis Error",
                description: "Failed to analyze growth opportunities. Please try again.",
                variant: "destructive"
            });
        } finally {
            setIsLoading(false);
        }
    };

    const analyzeCustomerPatterns = (invoices, customers) => {
        const customerData = {};
        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

        // Analyze each customer's purchase patterns
        invoices.forEach(invoice => {
            const customerId = invoice.customer_id;
            if (!customerData[customerId]) {
                customerData[customerId] = {
                    customer_name: invoice.client_name,
                    total_purchases: 0,
                    invoice_count: 0,
                    last_purchase: null,
                    avg_order_value: 0,
                    product_categories: new Set(),
                    purchase_frequency: 0
                };
            }

            const data = customerData[customerId];
            data.total_purchases += invoice.total_amount || 0;
            data.invoice_count += 1;
            
            const invoiceDate = new Date(invoice.invoice_date);
            if (!data.last_purchase || invoiceDate > new Date(data.last_purchase)) {
                data.last_purchase = invoice.invoice_date;
            }

            // Analyze product diversity
            if (invoice.line_items) {
                invoice.line_items.forEach(item => {
                    data.product_categories.add(item.description);
                });
            }
        });

        // Calculate averages and identify patterns
        return Object.values(customerData).map(customer => ({
            ...customer,
            avg_order_value: customer.invoice_count > 0 ? customer.total_purchases / customer.invoice_count : 0,
            product_diversity: customer.product_categories.size,
            days_since_last_purchase: customer.last_purchase ? 
                Math.floor((new Date() - new Date(customer.last_purchase)) / (1000 * 60 * 60 * 24)) : null,
            is_at_risk: customer.last_purchase ? 
                (new Date() - new Date(customer.last_purchase)) > (90 * 24 * 60 * 60 * 1000) : false
        })).sort((a, b) => b.total_purchases - a.total_purchases);
    };

    const analyzeProductPerformance = (invoices, items) => {
        const productData = {};

        invoices.forEach(invoice => {
            if (invoice.line_items) {
                invoice.line_items.forEach(lineItem => {
                    const productKey = lineItem.item_id || lineItem.description;
                    if (!productData[productKey]) {
                        productData[productKey] = {
                            name: lineItem.description,
                            total_revenue: 0,
                            units_sold: 0,
                            invoice_count: 0,
                            unique_customers: new Set()
                        };
                    }

                    const data = productData[productKey];
                    data.total_revenue += lineItem.total || 0;
                    data.units_sold += lineItem.quantity || 0;
                    data.invoice_count += 1;
                    data.unique_customers.add(invoice.customer_id);
                });
            }
        });

        return Object.values(productData).map(product => ({
            ...product,
            customer_count: product.unique_customers.size,
            avg_revenue_per_customer: product.unique_customers.size > 0 ? 
                product.total_revenue / product.unique_customers.size : 0
        })).sort((a, b) => b.total_revenue - a.total_revenue);
    };

    const executeOpportunity = (opportunity) => {
        toast({
            title: "Opportunity Noted",
            description: `${opportunity.title} has been added to your action items`,
            variant: "default"
        });
    };

    const getDifficultyColor = (difficulty) => {
        switch (difficulty) {
            case 'Easy': return 'bg-green-100 text-green-800';
            case 'Medium': return 'bg-yellow-100 text-yellow-800';
            case 'Hard': return 'bg-red-100 text-red-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    const getPriorityColor = (priority) => {
        switch (priority) {
            case 'High': return 'bg-red-100 text-red-800';
            case 'Medium': return 'bg-yellow-100 text-yellow-800';
            case 'Low': return 'bg-blue-100 text-blue-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    const getOpportunityIcon = (type) => {
        // CRITICAL FIX: Prevent crash when type is undefined
        if (!type) {
            return <Star className="w-5 h-5 text-neu-accent" />;
        }
        switch (type.toLowerCase()) {
            case 'customer re-engagement':
            case 'reactivation':
                return <Users className="w-5 h-5 text-blue-600" />;
            case 'upselling':
            case 'cross-selling':
                return <TrendingUp className="w-5 h-5 text-green-600" />;
            case 'product development':
            case 'new product':
                return <Package className="w-5 h-5 text-purple-600" />;
            case 'seasonal':
            case 'timing':
                return <Clock className="w-5 h-5 text-orange-600" />;
            default:
                return <Star className="w-5 h-5 text-neu-accent" />;
        }
    };

    if (isLoading) {
        return (
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-neu-accent" />
                        Growth Opportunity Finder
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
                    <TrendingUp className="w-5 h-5 text-neu-accent" />
                    AI-Powered Growth Opportunities
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Quick Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="neu-inset p-4 rounded-xl text-center">
                        <TrendingUp className="w-6 h-6 mx-auto text-green-600 mb-2" />
                        <div className="text-sm text-neu-text-secondary">Revenue Opportunities</div>
                        <div className="text-lg font-bold text-neu-text-primary">
                            KES {opportunities.reduce((sum, opp) => sum + (opp.potential_revenue || 0), 0).toLocaleString()}
                        </div>
                    </div>
                    
                    <div className="neu-inset p-4 rounded-xl text-center">
                        <Star className="w-6 h-6 mx-auto text-blue-600 mb-2" />
                        <div className="text-sm text-neu-text-secondary">High Priority</div>
                        <div className="text-lg font-bold text-neu-text-primary">
                            {opportunities.filter(opp => opp.priority === 'High').length}
                        </div>
                    </div>

                    <div className="neu-inset p-4 rounded-xl text-center">
                        <Clock className="w-6 h-6 mx-auto text-orange-600 mb-2" />
                        <div className="text-sm text-neu-text-secondary">Quick Wins</div>
                        <div className="text-lg font-bold text-neu-text-primary">
                            {opportunities.filter(opp => opp.difficulty === 'Easy').length}
                        </div>
                    </div>
                </div>

                {/* Growth Opportunities */}
                <div className="space-y-4">
                    <h4 className="font-medium text-neu-text-primary">
                        🚀 Identified Growth Opportunities
                    </h4>
                    {opportunities.map((opportunity, index) => (
                        <div key={index} className="neu-inset p-5 rounded-xl">
                            <div className="flex items-start justify-between mb-3">
                                <div className="flex items-start gap-3">
                                    {getOpportunityIcon(opportunity.type)}
                                    <div className="flex-1">
                                        <h5 className="font-semibold text-neu-text-primary text-lg">
                                            {opportunity.title}
                                        </h5>
                                        <p className="text-neu-text-secondary mt-1">
                                            {opportunity.description}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <Badge className={getPriorityColor(opportunity.priority)}>
                                        {opportunity.priority}
                                    </Badge>
                                    <Badge className={getDifficultyColor(opportunity.difficulty)}>
                                        {opportunity.difficulty}
                                    </Badge>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                                <div className="text-center neu-button p-3 rounded-xl">
                                    <DollarSign className="w-5 h-5 mx-auto text-green-600 mb-1" />
                                    <div className="text-xs text-neu-text-secondary">Potential Revenue</div>
                                    <div className="font-semibold text-neu-text-primary">
                                        KES {opportunity.potential_revenue?.toLocaleString() || 'TBD'}
                                    </div>
                                </div>
                                <div className="text-center neu-button p-3 rounded-xl">
                                    <Clock className="w-5 h-5 mx-auto text-blue-600 mb-1" />
                                    <div className="text-xs text-neu-text-secondary">Timeline</div>
                                    <div className="font-semibold text-neu-text-primary">
                                        {opportunity.timeline || 'TBD'}
                                    </div>
                                </div>
                                <div className="text-center neu-button p-3 rounded-xl">
                                    <Users className="w-5 h-5 mx-auto text-purple-600 mb-1" />
                                    <div className="text-xs text-neu-text-secondary">Customers Affected</div>
                                    <div className="font-semibold text-neu-text-primary">
                                        {opportunity.customers_affected?.length || 0}
                                    </div>
                                </div>
                            </div>

                            {opportunity.action_steps && opportunity.action_steps.length > 0 && (
                                <div className="mb-4">
                                    <h6 className="font-medium text-neu-text-primary mb-2 text-sm">
                                        Action Steps:
                                    </h6>
                                    <ul className="text-sm text-neu-text-secondary space-y-1">
                                        {opportunity.action_steps.map((step, stepIndex) => (
                                            <li key={stepIndex} className="flex items-start gap-2">
                                                <ArrowRight className="w-3 h-3 mt-1 flex-shrink-0 text-neu-accent" />
                                                <span>{step}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            <Button
                                onClick={() => executeOpportunity(opportunity)}
                                className="neu-button-interactive"
                                size="sm"
                            >
                                <Star className="w-4 h-4 mr-2" />
                                Add to Action Items
                            </Button>
                        </div>
                    ))}
                </div>

                {/* Customer Insights */}
                {customerInsights.length > 0 && (
                    <div className="neu-inset p-4 rounded-xl">
                        <h4 className="font-medium text-neu-text-primary mb-3">
                            👥 Customer-Specific Insights
                        </h4>
                        <div className="space-y-3">
                            {customerInsights.slice(0, 5).map((insight, index) => (
                                <div key={index} className="neu-button p-3 rounded-lg">
                                    <div className="flex justify-between items-start">
                                        <div className="flex-1">
                                            <h6 className="font-medium text-neu-text-primary text-sm">
                                                {insight.customer_name}
                                            </h6>
                                            <p className="text-xs text-neu-text-secondary mt-1">
                                                {insight.message}
                                            </p>
                                            <p className="text-xs text-neu-accent mt-1 font-medium">
                                                💡 {insight.action_suggestion}
                                            </p>
                                        </div>
                                        {insight.potential_value && (
                                            <div className="text-right">
                                                <div className="text-xs text-neu-text-secondary">Potential</div>
                                                <div className="text-sm font-semibold text-green-600">
                                                    KES {insight.potential_value.toLocaleString()}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Product Insights */}
                {productInsights.length > 0 && (
                    <div className="neu-inset p-4 rounded-xl">
                        <h4 className="font-medium text-neu-text-primary mb-3">
                            📦 Product Performance Insights
                        </h4>
                        <div className="space-y-3">
                            {productInsights.slice(0, 5).map((insight, index) => (
                                <div key={index} className="neu-button p-3 rounded-lg">
                                    <h6 className="font-medium text-neu-text-primary text-sm">
                                        {insight.product_name}
                                    </h6>
                                    <p className="text-xs text-neu-text-secondary mt-1">
                                        {insight.message}
                                    </p>
                                    <p className="text-xs text-neu-accent mt-1 font-medium">
                                        💡 {insight.action_suggestion}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {opportunities.length === 0 && (
                    <Alert className="border-blue-200 bg-blue-50">
                        <TrendingUp className="h-4 w-4 text-blue-600" />
                        <AlertDescription className="text-blue-800">
                            <strong>Analysis Complete:</strong> Continue recording business transactions to unlock more detailed growth opportunities.
                            The AI needs more data to identify specific patterns and recommendations.
                        </AlertDescription>
                    </Alert>
                )}
            </CardContent>
        </Card>
    );
}
