import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Shield, Building2, Users, Truck, Laptop, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

export default function InsuranceMarketplace({ companyProfile }) {
    const [riskProfile, setRiskProfile] = useState(null);
    const [insuranceQuotes, setInsuranceQuotes] = useState([]);
    const [selectedCoverage, setSelectedCoverage] = useState([]);
    const { toast } = useToast();

    useEffect(() => {
        assessBusinessRisk();
    }, [companyProfile]);

    const assessBusinessRisk = () => {
        // Assess risk based on business sector
        const sector = companyProfile?.business_sector;
        let riskLevel = 'medium';
        let recommendedCoverages = [];
        let basePremium = 50000; // Base premium in KES

        switch (sector) {
            case 'manufacturing':
                riskLevel = 'high';
                basePremium = 120000;
                recommendedCoverages = ['general_liability', 'product_liability', 'workers_compensation', 'equipment'];
                break;
            case 'construction':
                riskLevel = 'high';
                basePremium = 150000;
                recommendedCoverages = ['general_liability', 'workers_compensation', 'equipment', 'professional_indemnity'];
                break;
            case 'retail':
            case 'wholesale':
                riskLevel = 'medium';
                basePremium = 80000;
                recommendedCoverages = ['general_liability', 'stock_coverage', 'cyber_liability'];
                break;
            case 'professional_services':
                riskLevel = 'low';
                basePremium = 60000;
                recommendedCoverages = ['professional_indemnity', 'cyber_liability', 'general_liability'];
                break;
            default:
                riskLevel = 'medium';
                basePremium = 70000;
                recommendedCoverages = ['general_liability', 'cyber_liability'];
        }

        setRiskProfile({
            level: riskLevel,
            basePremium,
            recommendedCoverages,
            sector
        });

        generateInsuranceQuotes(basePremium, recommendedCoverages);
    };

    const generateInsuranceQuotes = (basePremium, recommended) => {
        const coverageTypes = {
            general_liability: {
                name: 'General Liability Insurance',
                description: 'Covers third-party claims for bodily injury and property damage',
                coverage: 'Up to KES 10M',
                premium: basePremium * 0.4,
                icon: Shield,
                essential: true
            },
            professional_indemnity: {
                name: 'Professional Indemnity',
                description: 'Protects against claims of professional negligence',
                coverage: 'Up to KES 5M',
                premium: basePremium * 0.3,
                icon: Users,
                essential: recommended.includes('professional_indemnity')
            },
            product_liability: {
                name: 'Product Liability',
                description: 'Covers damages caused by products you manufacture or sell',
                coverage: 'Up to KES 8M',
                premium: basePremium * 0.25,
                icon: Building2,
                essential: recommended.includes('product_liability')
            },
            workers_compensation: {
                name: 'Workers Compensation',
                description: 'Covers employee injuries and illness at work',
                coverage: 'As per WIBA requirements',
                premium: basePremium * 0.2,
                icon: Users,
                essential: recommended.includes('workers_compensation')
            },
            equipment: {
                name: 'Equipment & Machinery',
                description: 'Covers business equipment, machinery, and tools',
                coverage: 'Up to KES 3M',
                premium: basePremium * 0.15,
                icon: Laptop,
                essential: recommended.includes('equipment')
            },
            cyber_liability: {
                name: 'Cyber Liability',
                description: 'Protects against data breaches and cyber attacks',
                coverage: 'Up to KES 2M',
                premium: basePremium * 0.1,
                icon: Shield,
                essential: recommended.includes('cyber_liability')
            },
            stock_coverage: {
                name: 'Stock & Inventory',
                description: 'Covers loss or damage to business stock',
                coverage: 'Up to KES 5M',
                premium: basePremium * 0.12,
                icon: Building2,
                essential: recommended.includes('stock_coverage')
            }
        };

        // Generate quotes from different insurers
        const insurers = [
            { name: 'CIC General', discount: 0, rating: 4.5 },
            { name: 'Old Mutual', discount: 0.1, rating: 4.3 },
            { name: 'UAP Insurance', discount: 0.05, rating: 4.2 },
            { name: 'ICEA Lion', discount: 0.15, rating: 4.1 }
        ];

        const quotes = insurers.map(insurer => {
            const coverages = Object.entries(coverageTypes).map(([key, coverage]) => ({
                key,
                ...coverage,
                premium: Math.round(coverage.premium * (1 - insurer.discount))
            }));

            const totalPremium = coverages.reduce((sum, c) => sum + (recommended.includes(c.key) ? c.premium : 0), 0);

            return {
                ...insurer,
                coverages,
                totalPremium: Math.round(totalPremium),
                recommendedTotal: Math.round(totalPremium)
            };
        });

        setInsuranceQuotes(quotes.sort((a, b) => a.totalPremium - b.totalPremium));
    };

    const toggleCoverage = (insurerIndex, coverageKey) => {
        const key = `${insurerIndex}-${coverageKey}`;
        setSelectedCoverage(prev => 
            prev.includes(key) 
                ? prev.filter(item => item !== key)
                : [...prev, key]
        );
    };

    const calculateCustomQuote = (insurerIndex) => {
        const insurer = insuranceQuotes[insurerIndex];
        if (!insurer) return 0;

        return insurer.coverages.reduce((total, coverage) => {
            const key = `${insurerIndex}-${coverage.key}`;
            return total + (selectedCoverage.includes(key) ? coverage.premium : 0);
        }, 0);
    };

    const purchaseInsurance = (insurer, customQuote = null) => {
        toast({
            title: "Insurance Application Started",
            description: `Your application with ${insurer.name} has been initiated. You'll be contacted for next steps.`,
            variant: "default"
        });
    };

    const getRiskColor = (level) => {
        switch (level) {
            case 'low': return 'bg-green-100 text-green-800';
            case 'medium': return 'bg-yellow-100 text-yellow-800';
            case 'high': return 'bg-red-100 text-red-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    const getRatingStars = (rating) => {
        return '★'.repeat(Math.floor(rating)) + '☆'.repeat(5 - Math.floor(rating));
    };

    if (!riskProfile) {
        return (
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Shield className="w-5 h-5 text-neu-accent" />
                        Insurance Marketplace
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
                    <Shield className="w-5 h-5 text-neu-accent" />
                    Business Insurance Marketplace
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Risk Assessment */}
                <div className="neu-inset p-4 rounded-xl">
                    <h4 className="font-medium text-neu-text-primary mb-3">
                        Your Business Risk Profile
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="text-center">
                            <div className="text-lg font-bold text-neu-text-primary capitalize">
                                {riskProfile.sector?.replace('_', ' ')}
                            </div>
                            <div className="text-xs text-neu-text-secondary">Business Sector</div>
                        </div>
                        <div className="text-center">
                            <Badge className={getRiskColor(riskProfile.level)}>
                                {riskProfile.level.toUpperCase()} RISK
                            </Badge>
                            <div className="text-xs text-neu-text-secondary mt-1">Risk Level</div>
                        </div>
                        <div className="text-center">
                            <div className="text-lg font-bold text-neu-text-primary">
                                KES {riskProfile.basePremium.toLocaleString()}
                            </div>
                            <div className="text-xs text-neu-text-secondary">Est. Annual Premium</div>
                        </div>
                    </div>
                </div>

                <Tabs defaultValue="recommended" className="w-full">
                    <TabsList className="grid w-full grid-cols-2 neu-inset rounded-2xl p-1">
                        <TabsTrigger value="recommended" className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all">
                            <CheckCircle2 className="w-4 h-4 mr-2" />
                            Recommended Packages
                        </TabsTrigger>
                        <TabsTrigger value="custom" className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all">
                            <Shield className="w-4 h-4 mr-2" />
                            Custom Coverage
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="recommended" className="mt-6">
                        <div className="space-y-4">
                            {insuranceQuotes.map((insurer, index) => (
                                <div key={index} className="neu-inset p-5 rounded-xl">
                                    <div className="flex justify-between items-start mb-4">
                                        <div>
                                            <h5 className="font-semibold text-neu-text-primary text-lg">
                                                {insurer.name}
                                            </h5>
                                            <div className="flex items-center gap-2 mt-1">
                                                <span className="text-sm text-yellow-600">
                                                    {getRatingStars(insurer.rating)}
                                                </span>
                                                <span className="text-xs text-neu-text-secondary">
                                                    {insurer.rating}/5.0
                                                </span>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-xl font-bold text-neu-text-primary">
                                                KES {insurer.totalPremium.toLocaleString()}
                                            </div>
                                            <div className="text-xs text-neu-text-secondary">
                                                Annual Premium
                                            </div>
                                            {insurer.discount > 0 && (
                                                <Badge className="bg-green-100 text-green-800 mt-1">
                                                    {Math.round(insurer.discount * 100)}% OFF
                                                </Badge>
                                            )}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                                        {insurer.coverages
                                            .filter(coverage => riskProfile.recommendedCoverages.includes(coverage.key))
                                            .map((coverage, idx) => {
                                                const IconComponent = coverage.icon;
                                                return (
                                                    <div key={idx} className="neu-button p-3 rounded-lg">
                                                        <div className="flex items-start gap-3">
                                                            <IconComponent className="w-5 h-5 text-neu-accent mt-1 flex-shrink-0" />
                                                            <div className="flex-1 min-w-0">
                                                                <h6 className="font-medium text-neu-text-primary text-sm">
                                                                    {coverage.name}
                                                                </h6>
                                                                <p className="text-xs text-neu-text-secondary mt-1">
                                                                    {coverage.description}
                                                                </p>
                                                                <div className="flex justify-between items-center mt-2">
                                                                    <span className="text-xs font-medium text-green-600">
                                                                        {coverage.coverage}
                                                                    </span>
                                                                    <span className="text-xs font-semibold text-neu-text-primary">
                                                                        KES {coverage.premium.toLocaleString()}/yr
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                    </div>

                                    <Button
                                        onClick={() => purchaseInsurance(insurer)}
                                        className="w-full neu-button-interactive"
                                    >
                                        <Shield className="w-4 h-4 mr-2" />
                                        Get Quote from {insurer.name}
                                    </Button>
                                </div>
                            ))}
                        </div>
                    </TabsContent>

                    <TabsContent value="custom" className="mt-6">
                        <div className="space-y-4">
                            {insuranceQuotes.map((insurer, insurerIndex) => (
                                <div key={insurerIndex} className="neu-inset p-5 rounded-xl">
                                    <div className="flex justify-between items-center mb-4">
                                        <h5 className="font-semibold text-neu-text-primary">
                                            {insurer.name} - Custom Coverage
                                        </h5>
                                        <div className="text-right">
                                            <div className="text-lg font-bold text-neu-text-primary">
                                                KES {calculateCustomQuote(insurerIndex).toLocaleString()}
                                            </div>
                                            <div className="text-xs text-neu-text-secondary">
                                                Selected Premium
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid gap-3 mb-4">
                                        {insurer.coverages.map((coverage, coverageIndex) => {
                                            const key = `${insurerIndex}-${coverage.key}`;
                                            const isSelected = selectedCoverage.includes(key);
                                            const IconComponent = coverage.icon;
                                            
                                            return (
                                                <div 
                                                    key={coverageIndex}
                                                    onClick={() => toggleCoverage(insurerIndex, coverage.key)}
                                                    className={`cursor-pointer transition-all ${
                                                        isSelected 
                                                            ? 'neu-button ring-2 ring-neu-accent' 
                                                            : 'neu-inset hover:neu-button'
                                                    } p-3 rounded-lg`}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex items-center gap-2">
                                                            <input
                                                                type="checkbox"
                                                                checked={isSelected}
                                                                onChange={() => toggleCoverage(insurerIndex, coverage.key)}
                                                                className="neu-inset rounded"
                                                            />
                                                            <IconComponent className="w-4 h-4 text-neu-accent" />
                                                        </div>
                                                        <div className="flex-1">
                                                            <div className="flex justify-between items-start">
                                                                <div>
                                                                    <h6 className="font-medium text-neu-text-primary text-sm">
                                                                        {coverage.name}
                                                                        {coverage.essential && (
                                                                            <Badge className="ml-2 bg-red-100 text-red-800 text-xs">
                                                                                Essential
                                                                            </Badge>
                                                                        )}
                                                                    </h6>
                                                                    <p className="text-xs text-neu-text-secondary mt-1">
                                                                        {coverage.description}
                                                                    </p>
                                                                </div>
                                                                <div className="text-right">
                                                                    <div className="text-sm font-semibold text-neu-text-primary">
                                                                        KES {coverage.premium.toLocaleString()}
                                                                    </div>
                                                                    <div className="text-xs text-neu-text-secondary">
                                                                        per year
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <Button
                                        onClick={() => purchaseInsurance(insurer, calculateCustomQuote(insurerIndex))}
                                        disabled={calculateCustomQuote(insurerIndex) === 0}
                                        className="w-full neu-button-interactive"
                                    >
                                        <Shield className="w-4 h-4 mr-2" />
                                        Get Custom Quote - KES {calculateCustomQuote(insurerIndex).toLocaleString()}
                                    </Button>
                                </div>
                            ))}
                        </div>
                    </TabsContent>
                </Tabs>

                {/* Insurance Tips */}
                <div className="neu-inset p-4 rounded-xl">
                    <h4 className="font-medium text-neu-text-primary mb-3">
                        💡 Insurance Tips for Your Business:
                    </h4>
                    <ul className="text-sm text-neu-text-secondary space-y-2">
                        <li className="flex items-start gap-2">
                            <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                            <span>Start with essential coverages like General Liability</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
                            <span>Review your coverage annually as your business grows</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <div className="w-2 h-2 bg-purple-500 rounded-full mt-2 flex-shrink-0"></div>
                            <span>Cyber liability is becoming essential for all businesses</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <div className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0"></div>
                            <span>Bundle policies with one insurer for potential discounts</span>
                        </li>
                    </ul>
                </div>
            </CardContent>
        </Card>
    );
}