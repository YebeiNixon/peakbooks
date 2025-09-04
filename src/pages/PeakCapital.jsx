import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { DollarSign, TrendingUp, Shield, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { User } from '@/api/entities';
import { CompanyProfile } from '@/api/entities';

export default function PeakCapitalPage() {
    const [user, setUser] = useState(null);
    const [companyProfile, setCompanyProfile] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const { toast } = useToast();

    useEffect(() => {
        const loadData = async () => {
            try {
                const currentUser = await User.me();
                setUser(currentUser);
                
                if (currentUser.company_id) {
                    const profiles = await CompanyProfile.filter({ company_id: currentUser.company_id });
                    if (profiles.length > 0) {
                        setCompanyProfile(profiles[0]);
                    }
                }
            } catch (error) {
                console.error('Error loading data:', error);
            } finally {
                setIsLoading(false);
            }
        };

        loadData();
    }, []);

    // ITEM #7: Show "Coming soon" message
    const handleApplyLoan = () => {
        toast({
            title: "Coming Soon",
            description: "We're working on connecting with microfinance partners to bring you the best loan options. This feature will be available soon!",
            variant: "default",
        });
    };

    const loanProducts = [
        {
            name: "Working Capital Loan",
            amount: "Up to KES 500,000",
            term: "3-12 months",
            rate: "From 12% per annum",
            description: "Quick access to funds for daily business operations",
            features: ["Fast approval", "Flexible repayment", "No collateral needed"]
        },
        {
            name: "Equipment Financing",
            amount: "Up to KES 2,000,000",
            term: "6-36 months", 
            rate: "From 15% per annum",
            description: "Finance new equipment and machinery for your business",
            features: ["Equipment as collateral", "Structured payments", "Tax benefits"]
        },
        {
            name: "Invoice Financing",
            amount: "Up to 80% of invoice value",
            term: "30-90 days",
            rate: "From 2% per month",
            description: "Get paid immediately on your outstanding invoices",
            features: ["Same day funding", "No credit checks", "Invoice management"]
        }
    ];

    if (isLoading) {
        return (
            <div className="min-h-screen bg-neu-base flex items-center justify-center">
                <div className="text-center">
                    <div className="w-16 h-16 neu-button rounded-full animate-pulse mx-auto mb-4"></div>
                    <p className="text-neu-text-secondary">Loading PeakCapital...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-neu-base p-6">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="neu-card p-8"
                >
                    <div className="flex items-center gap-6">
                        <div className="w-20 h-20 neu-button rounded-3xl flex items-center justify-center">
                            <DollarSign className="w-10 h-10 text-neu-accent" />
                        </div>
                        <div>
                            <h1 className="text-4xl font-bold text-neu-text-primary">PeakCapital</h1>
                            <p className="text-neu-text-secondary text-lg mt-2">Access business financing to grow your company</p>
                            <Badge className="mt-3 neu-button border-0 text-neu-accent">Coming Soon</Badge>
                        </div>
                    </div>
                </motion.div>

                {/* Loan Products */}
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {loanProducts.map((product, index) => (
                        <motion.div
                            key={product.name}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                        >
                            <Card className="neu-card h-full">
                                <CardHeader>
                                    <CardTitle className="text-xl text-neu-text-primary">{product.name}</CardTitle>
                                    <CardDescription className="text-neu-text-secondary">{product.description}</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-2">
                                        <div className="flex justify-between">
                                            <span className="text-sm text-neu-text-secondary">Amount:</span>
                                            <span className="text-sm font-medium text-neu-text-primary">{product.amount}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-sm text-neu-text-secondary">Term:</span>
                                            <span className="text-sm font-medium text-neu-text-primary">{product.term}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-sm text-neu-text-secondary">Rate:</span>
                                            <span className="text-sm font-medium text-neu-text-primary">{product.rate}</span>
                                        </div>
                                    </div>
                                    
                                    <div className="space-y-2">
                                        <p className="text-sm font-medium text-neu-text-primary">Features:</p>
                                        {product.features.map((feature, idx) => (
                                            <div key={idx} className="flex items-center gap-2">
                                                <CheckCircle className="w-4 h-4 text-green-600" />
                                                <span className="text-sm text-neu-text-secondary">{feature}</span>
                                            </div>
                                        ))}
                                    </div>
                                    
                                    <Button 
                                        className="w-full neu-button-interactive mt-4"
                                        onClick={handleApplyLoan}
                                    >
                                        Apply Now
                                    </Button>
                                </CardContent>
                            </Card>
                        </motion.div>
                    ))}
                </div>

                {/* Benefits Section */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="neu-card p-8"
                >
                    <h2 className="text-2xl font-bold text-neu-text-primary mb-6">Why Choose PeakCapital?</h2>
                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                        <div className="text-center">
                            <div className="w-16 h-16 neu-button rounded-2xl flex items-center justify-center mx-auto mb-4">
                                <Clock className="w-8 h-8 text-neu-accent" />
                            </div>
                            <h3 className="font-semibold text-neu-text-primary mb-2">Fast Approval</h3>
                            <p className="text-sm text-neu-text-secondary">Get approved in as little as 24 hours</p>
                        </div>
                        <div className="text-center">
                            <div className="w-16 h-16 neu-button rounded-2xl flex items-center justify-center mx-auto mb-4">
                                <Shield className="w-8 h-8 text-neu-accent" />
                            </div>
                            <h3 className="font-semibold text-neu-text-primary mb-2">Secure Process</h3>
                            <p className="text-sm text-neu-text-secondary">Bank-level security for all applications</p>
                        </div>
                        <div className="text-center">
                            <div className="w-16 h-16 neu-button rounded-2xl flex items-center justify-center mx-auto mb-4">
                                <TrendingUp className="w-8 h-8 text-neu-accent" />
                            </div>
                            <h3 className="font-semibold text-neu-text-primary mb-2">Competitive Rates</h3>
                            <p className="text-sm text-neu-text-secondary">Best rates in the market</p>
                        </div>
                        <div className="text-center">
                            <div className="w-16 h-16 neu-button rounded-2xl flex items-center justify-center mx-auto mb-4">
                                <CheckCircle className="w-8 h-8 text-neu-accent" />
                            </div>
                            <h3 className="font-semibold text-neu-text-primary mb-2">No Hidden Fees</h3>
                            <p className="text-sm text-neu-text-secondary">Transparent pricing with no surprises</p>
                        </div>
                    </div>
                </motion.div>

                {/* Call to Action */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6 }}
                    className="neu-card p-8 text-center"
                >
                    <AlertCircle className="w-16 h-16 text-orange-500 mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-neu-text-primary mb-4">Coming Soon!</h2>
                    <p className="text-neu-text-secondary mb-6 max-w-2xl mx-auto">
                        We're partnering with leading microfinance institutions to bring you the best business loan options. 
                        Sign up to be notified when PeakCapital launches.
                    </p>
                    <Button className="neu-button-interactive" onClick={handleApplyLoan}>
                        Notify Me When Available
                    </Button>
                </motion.div>
            </div>
        </div>
    );
}