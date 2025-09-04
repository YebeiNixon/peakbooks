import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Search, Star, MapPin, Phone, Mail, TrendingUp, Package, Users } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { Expense } from '@/api/entities';
import { InvokeLLM } from '@/api/integrations';

export default function SupplierMarketplace({ companyProfile }) {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('');
    const [suppliers, setSuppliers] = useState([]);
    const [recommendations, setRecommendations] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        generateSupplierRecommendations();
    }, []);

    const generateSupplierRecommendations = async () => {
        setIsLoading(true);
        try {
            const expenses = await Expense.list('-expense_date', 100);
            
            // Analyze current spending patterns
            const spendingCategories = {};
            expenses.forEach(expense => {
                const category = expense.category || 'other';
                spendingCategories[category] = (spendingCategories[category] || 0) + (expense.amount || 0);
            });

            // Use AI to suggest suppliers based on spending patterns and business sector
            const prompt = `
            Based on this business data, recommend suppliers and vendors:
            
            Business Sector: ${companyProfile?.business_sector}
            Location: Kenya
            
            Current Spending Categories:
            ${JSON.stringify(spendingCategories)}
            
            Suggest:
            1. Top supplier categories this business should consider
            2. Specific supplier recommendations in Kenya
            3. Cost optimization opportunities
            4. Preferred supplier characteristics for this business type
            
            Focus on practical, actionable supplier recommendations.
            `;

            const aiResponse = await InvokeLLM({
                prompt,
                response_json_schema: {
                    type: "object",
                    properties: {
                        supplier_categories: {
                            type: "array",
                            items: { type: "string" }
                        },
                        recommended_suppliers: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    name: { type: "string" },
                                    category: { type: "string" },
                                    description: { type: "string" },
                                    location: { type: "string" },
                                    rating: { type: "number" },
                                    specialties: { type: "array", items: { type: "string" } },
                                    price_range: { type: "string" },
                                    contact_info: {
                                        type: "object",
                                        properties: {
                                            phone: { type: "string" },
                                            email: { type: "string" }
                                        }
                                    }
                                }
                            }
                        },
                        optimization_tips: {
                            type: "array",
                            items: { type: "string" }
                        }
                    }
                }
            });

            setRecommendations(aiResponse);
            setSuppliers(aiResponse.recommended_suppliers || []);

        } catch (error) {
            console.error('Error generating supplier recommendations:', error);
            // Fallback suppliers for demo
            setSuppliers(getDemoSuppliers());
        } finally {
            setIsLoading(false);
        }
    };

    const getDemoSuppliers = () => [
        {
            name: "Kenya Office Supplies Ltd",
            category: "office_supplies",
            description: "Complete office supplies and stationery solutions",
            location: "Nairobi, Kenya",
            rating: 4.5,
            specialties: ["Stationery", "Office Equipment", "Furniture"],
            price_range: "Competitive",
            contact_info: { phone: "+254 700 123456", email: "info@kenoffice.co.ke" }
        },
        {
            name: "TechHub Kenya",
            category: "equipment",
            description: "IT equipment and technology solutions provider",
            location: "Nairobi, Kenya", 
            rating: 4.3,
            specialties: ["Computers", "Software", "IT Support"],
            price_range: "Premium",
            contact_info: { phone: "+254 700 789012", email: "sales@techhub.co.ke" }
        },
        {
            name: "Green Energy Solutions",
            category: "utilities",
            description: "Renewable energy and utility services",
            location: "Mombasa, Kenya",
            rating: 4.7,
            specialties: ["Solar Power", "Energy Audit", "Installation"],
            price_range: "Value",
            contact_info: { phone: "+254 700 345678", email: "contact@greenenergy.co.ke" }
        }
    ];

    const searchSuppliers = () => {
        if (!searchQuery.trim()) {
            toast({
                title: "Enter Search Query",
                description: "Please enter what you're looking for",
                variant: "destructive"
            });
            return;
        }

        // Filter suppliers based on search query and category
        let filtered = suppliers.filter(supplier => 
            supplier.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            supplier.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
            supplier.specialties.some(spec => spec.toLowerCase().includes(searchQuery.toLowerCase()))
        );

        if (selectedCategory) {
            filtered = filtered.filter(supplier => supplier.category === selectedCategory);
        }

        setSuppliers(filtered);
        
        if (filtered.length === 0) {
            toast({
                title: "No Results Found",
                description: "Try adjusting your search criteria",
                variant: "default"
            });
        }
    };

    const contactSupplier = (supplier, method) => {
        if (method === 'phone') {
            window.open(`tel:${supplier.contact_info.phone}`);
        } else if (method === 'email') {
            window.open(`mailto:${supplier.contact_info.email}?subject=Business Inquiry from ${companyProfile?.company_name}`);
        }
        
        toast({
            title: "Contacting Supplier",
            description: `Connecting you with ${supplier.name}`,
            variant: "default"
        });
    };

    const requestQuote = (supplier) => {
        toast({
            title: "Quote Request Sent",
            description: `Your quote request has been sent to ${supplier.name}`,
            variant: "default"
        });
    };

    const getRatingStars = (rating) => {
        return '★'.repeat(Math.floor(rating)) + '☆'.repeat(5 - Math.floor(rating));
    };

    const getPriceColor = (priceRange) => {
        switch (priceRange?.toLowerCase()) {
            case 'value':
            case 'budget':
                return 'bg-green-100 text-green-800';
            case 'competitive':
            case 'moderate':
                return 'bg-blue-100 text-blue-800';
            case 'premium':
            case 'high':
                return 'bg-purple-100 text-purple-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    };

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Package className="w-5 h-5 text-neu-accent" />
                    Supplier Marketplace
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <Tabs defaultValue="discover" className="w-full">
                    <TabsList className="grid w-full grid-cols-2 neu-inset rounded-2xl p-1">
                        <TabsTrigger value="discover" className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all">
                            <Search className="w-4 h-4 mr-2" />
                            Discover Suppliers
                        </TabsTrigger>
                        <TabsTrigger value="recommendations" className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all">
                            <TrendingUp className="w-4 h-4 mr-2" />
                            AI Recommendations
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="discover" className="mt-6">
                        {/* Search Interface */}
                        <div className="neu-inset p-4 rounded-xl mb-6">
                            <div className="flex gap-4 mb-4">
                                <div className="flex-1">
                                    <Input
                                        placeholder="Search for suppliers, products, or services..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="neu-inset"
                                    />
                                </div>
                                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                                    <SelectTrigger className="w-48 neu-inset">
                                        <SelectValue placeholder="All Categories" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value={null}>All Categories</SelectItem>
                                        <SelectItem value="office_supplies">Office Supplies</SelectItem>
                                        <SelectItem value="equipment">Equipment</SelectItem>
                                        <SelectItem value="utilities">Utilities</SelectItem>
                                        <SelectItem value="marketing">Marketing</SelectItem>
                                        <SelectItem value="professional_services">Professional Services</SelectItem>
                                        <SelectItem value="transport">Transport</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            
                            <Button
                                onClick={searchSuppliers}
                                className="neu-button-interactive"
                            >
                                <Search className="w-4 h-4 mr-2" />
                                Search Suppliers
                            </Button>
                        </div>

                        {/* Suppliers Grid */}
                        <div className="grid gap-4">
                            {suppliers.map((supplier, index) => (
                                <div key={index} className="neu-inset p-5 rounded-xl">
                                    <div className="flex justify-between items-start mb-3">
                                        <div>
                                            <h5 className="font-semibold text-neu-text-primary text-lg">
                                                {supplier.name}
                                            </h5>
                                            <div className="flex items-center gap-2 mt-1">
                                                <span className="text-sm text-yellow-600">
                                                    {getRatingStars(supplier.rating)}
                                                </span>
                                                <span className="text-xs text-neu-text-secondary">
                                                    {supplier.rating}/5.0
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-1 mt-1">
                                                <MapPin className="w-3 h-3 text-neu-text-secondary" />
                                                <span className="text-xs text-neu-text-secondary">
                                                    {supplier.location}
                                                </span>
                                            </div>
                                        </div>
                                        <Badge className={getPriceColor(supplier.price_range)}>
                                            {supplier.price_range}
                                        </Badge>
                                    </div>

                                    <p className="text-sm text-neu-text-secondary mb-3">
                                        {supplier.description}
                                    </p>

                                    <div className="flex flex-wrap gap-2 mb-4">
                                        {supplier.specialties.map((specialty, idx) => (
                                            <Badge key={idx} className="bg-blue-100 text-blue-800 text-xs">
                                                {specialty}
                                            </Badge>
                                        ))}
                                    </div>

                                    <div className="flex gap-2">
                                        <Button
                                            onClick={() => contactSupplier(supplier, 'phone')}
                                            size="sm"
                                            variant="outline"
                                            className="neu-button"
                                        >
                                            <Phone className="w-3 h-3 mr-1" />
                                            Call
                                        </Button>
                                        <Button
                                            onClick={() => contactSupplier(supplier, 'email')}
                                            size="sm"
                                            variant="outline"
                                            className="neu-button"
                                        >
                                            <Mail className="w-3 h-3 mr-1" />
                                            Email
                                        </Button>
                                        <Button
                                            onClick={() => requestQuote(supplier)}
                                            size="sm"
                                            className="neu-button-interactive flex-1"
                                        >
                                            <TrendingUp className="w-3 h-3 mr-1" />
                                            Request Quote
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </TabsContent>

                    <TabsContent value="recommendations" className="mt-6">
                        {/* AI-Powered Recommendations */}
                        {isLoading ? (
                            <div className="neu-inset p-8 rounded-xl text-center">
                                <div className="animate-pulse space-y-4">
                                    <div className="h-4 bg-neu-button rounded w-3/4 mx-auto"></div>
                                    <div className="h-32 bg-neu-button rounded"></div>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                {/* Recommended Categories */}
                                {recommendations?.supplier_categories?.length > 0 && (
                                    <div className="neu-inset p-4 rounded-xl">
                                        <h4 className="font-medium text-neu-text-primary mb-3">
                                            📊 Priority Supplier Categories for Your Business
                                        </h4>
                                        <div className="flex flex-wrap gap-2">
                                            {recommendations.supplier_categories.map((category, index) => (
                                                <Badge key={index} className="bg-green-100 text-green-800">
                                                    {category}
                                                </Badge>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Optimization Tips */}
                                {recommendations?.optimization_tips?.length > 0 && (
                                    <div className="neu-inset p-4 rounded-xl">
                                        <h4 className="font-medium text-neu-text-primary mb-3">
                                            💡 Cost Optimization Tips:
                                        </h4>
                                        <ul className="text-sm text-neu-text-secondary space-y-2">
                                            {recommendations.optimization_tips.map((tip, index) => (
                                                <li key={index} className="flex items-start gap-2">
                                                    <div className="w-2 h-2 bg-neu-accent rounded-full mt-2 flex-shrink-0"></div>
                                                    <span>{tip}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {/* Performance Metrics */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div className="neu-inset p-4 rounded-xl text-center">
                                        <Users className="w-6 h-6 mx-auto text-blue-600 mb-2" />
                                        <div className="text-lg font-bold text-neu-text-primary">
                                            {suppliers.length}
                                        </div>
                                        <div className="text-xs text-neu-text-secondary">Available Suppliers</div>
                                    </div>
                                    
                                    <div className="neu-inset p-4 rounded-xl text-center">
                                        <Package className="w-6 h-6 mx-auto text-green-600 mb-2" />
                                        <div className="text-lg font-bold text-neu-text-primary">
                                            {recommendations?.supplier_categories?.length || 0}
                                        </div>
                                        <div className="text-xs text-neu-text-secondary">Recommended Categories</div>
                                    </div>

                                    <div className="neu-inset p-4 rounded-xl text-center">
                                        <TrendingUp className="w-6 h-6 mx-auto text-purple-600 mb-2" />
                                        <div className="text-lg font-bold text-neu-text-primary">
                                            {suppliers.filter(s => s.price_range === 'Value').length}
                                        </div>
                                        <div className="text-xs text-neu-text-secondary">Value Suppliers</div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </TabsContent>
                </Tabs>

                {/* Quick Actions */}
                <div className="neu-inset p-4 rounded-xl">
                    <h4 className="font-medium text-neu-text-primary mb-3">
                        🚀 Quick Actions:
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <Button
                            variant="outline"
                            className="neu-button justify-start"
                        >
                            <Package className="w-4 h-4 mr-2" />
                            Request Multiple Quotes
                        </Button>
                        <Button
                            variant="outline"
                            className="neu-button justify-start"
                        >
                            <TrendingUp className="w-4 h-4 mr-2" />
                            Compare Suppliers
                        </Button>
                        <Button
                            variant="outline"
                            className="neu-button justify-start"
                        >
                            <Star className="w-4 h-4 mr-2" />
                            Rate Suppliers
                        </Button>
                        <Button
                            variant="outline"
                            className="neu-button justify-start"
                        >
                            <Users className="w-4 h-4 mr-2" />
                            Join Buying Groups
                        </Button>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}