import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
    Building2, 
    CheckCircle, 
    Star, 
    ArrowRight, 
    Shield, 
    Smartphone, 
    BarChart3,
    Users,
    Calculator,
    FileText,
    CreditCard,
    Zap
} from 'lucide-react';
import { User } from '@/api/entities';
import { createPageUrl } from '@/utils';
import { useNavigate } from 'react-router-dom';

export default function MarketingSite() {
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const handleLogin = async (isSignUp = false) => {
        setIsLoading(true);
        try {
            // The login function handles both login and signup flow
            await User.login(); 
        } catch (error) {
            console.error('Login/Signup failed:', error);
            setIsLoading(false);
        }
        // No need to setIsLoading(false) here as the page will redirect
    };

    const features = [
        {
            icon: <FileText className="w-8 h-8 text-blue-600" />,
            title: "Professional Invoicing",
            description: "Create, send, and track invoices with automated reminders and payment tracking."
        },
        {
            icon: <BarChart3 className="w-8 h-8 text-green-600" />,
            title: "Real-time Reports",
            description: "Get instant insights with P&L statements, cash flow reports, and financial dashboards."
        },
        {
            icon: <Smartphone className="w-8 h-8 text-purple-600" />,
            title: "M-Pesa Integration",
            description: "Seamlessly connect with M-Pesa for automated payment reconciliation."
        },
        {
            icon: <Calculator className="w-8 h-8 text-orange-600" />,
            title: "Expense Tracking",
            description: "Track business expenses, categorize costs, and manage supplier relationships."
        },
        {
            icon: <Users className="w-8 h-8 text-red-600" />,
            title: "Payroll Management",
            description: "Handle employee salaries, PAYE, NSSF, and generate statutory reports."
        },
        {
            icon: <Shield className="w-8 h-8 text-indigo-600" />,
            title: "Tax Compliance",
            description: "Automated VAT calculations and KRA-ready tax reports for easy filing."
        }
    ];

    const pricingPlans = [
        {
            name: "Starter",
            price: "1,499",
            period: "month",
            description: "Perfect for small businesses just getting started",
            features: [
                "Up to 50 invoices/month",
                "Basic expense tracking",
                "5 customers",
                "Email support",
                "Mobile app access"
            ],
            popular: false
        },
        {
            name: "Growth",
            price: "2,999",
            period: "month",
            description: "Ideal for growing businesses with more complex needs",
            features: [
                "Unlimited invoices",
                "Full expense management", 
                "Unlimited customers",
                "Payroll for up to 10 employees",
                "M-Pesa integration",
                "Advanced reports",
                "Priority support"
            ],
            popular: true
        },
        {
            name: "Enterprise",
            price: "4,999",
            period: "month",
            description: "Complete solution for established businesses",
            features: [
                "Everything in Growth",
                "Unlimited employees",
                "Multi-branch support",
                "Custom integrations",
                "Dedicated account manager",
                "Advanced analytics",
                "API access"
            ],
            popular: false
        }
    ];

    const testimonials = [
        {
            name: "Sarah Wanjiku",
            company: "Wanjiku Boutique",
            content: "PeakBooks transformed how I manage my fashion business. The M-Pesa integration alone saves me hours every week!",
            rating: 5
        },
        {
            name: "David Kamau",
            company: "Kamau Construction Ltd",
            content: "The payroll feature is amazing. PAYE calculations are automatic and the KRA reports are always accurate.",
            rating: 5
        },
        {
            name: "Grace Akinyi",
            company: "Akinyi Catering Services",
            content: "I love how easy it is to create professional invoices and track payments. My cash flow has never been clearer.",
            rating: 5
        }
    ];

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
            {/* Header */}
            <header className="bg-white shadow-sm border-b sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center py-6">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
                                <Building2 className="w-6 h-6 text-white" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold text-gray-900">PeakBooks</h1>
                                <p className="text-xs text-gray-500">Business Accounting Suite</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <Button 
                                variant="ghost" 
                                onClick={() => handleLogin(false)}
                                disabled={isLoading}
                                className="text-gray-600 hover:text-gray-900"
                            >
                                Log In
                            </Button>
                            <Button 
                                onClick={() => handleLogin(true)}
                                disabled={isLoading}
                                className="bg-blue-600 hover:bg-blue-700 text-white px-6"
                            >
                                {isLoading ? 'Loading...' : 'Start Free Trial'}
                            </Button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Hero Section */}
            <main>
                <section className="py-20 px-4 sm:px-6 lg:px-8">
                    <div className="max-w-4xl mx-auto text-center">
                        <Badge className="mb-6 bg-blue-100 text-blue-800 border-blue-200">
                            <Zap className="w-3 h-3 mr-1" />
                            #1 Accounting Software in Kenya
                        </Badge>
                        <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
                            Accounting Made
                            <span className="text-blue-600"> Simple</span>
                        </h1>
                        <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
                            The all-in-one accounting platform designed for Kenyan businesses. 
                            Manage invoices, track expenses, process payroll, and stay tax compliant.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-4 justify-center">
                            <Button 
                                size="lg" 
                                onClick={() => handleLogin(true)}
                                disabled={isLoading}
                                className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 text-lg"
                            >
                                {isLoading ? 'Loading...' : 'Start Free Trial'}
                                <ArrowRight className="w-5 h-5 ml-2" />
                            </Button>
                            <Button 
                                size="lg" 
                                variant="outline"
                                className="border-gray-300 px-8 py-3 text-lg"
                            >
                                Watch Demo
                            </Button>
                        </div>
                        <p className="text-sm text-gray-500 mt-4">
                            14-day free trial • No credit card required • Cancel anytime
                        </p>
                    </div>
                </section>

                {/* Features Section */}
                <section id="features" className="py-20 bg-white">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="text-center mb-16">
                            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                                Everything you need to run your business
                            </h2>
                            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
                                From invoicing to payroll, PeakBooks handles all your accounting needs
                                so you can focus on growing your business.
                            </p>
                        </div>
                        
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {features.map((feature, index) => (
                                <Card key={index} className="border-gray-200 hover:shadow-lg transition-shadow">
                                    <CardHeader>
                                        <div className="w-12 h-12 bg-gray-50 rounded-lg flex items-center justify-center mb-4">
                                            {feature.icon}
                                        </div>
                                        <CardTitle className="text-xl">{feature.title}</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <CardDescription className="text-gray-600">
                                            {feature.description}
                                        </CardDescription>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Pricing Section */}
                <section id="pricing" className="py-20 bg-gray-50">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="text-center mb-16">
                            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                                Simple, transparent pricing
                            </h2>
                            <p className="text-xl text-gray-600">
                                Choose the plan that fits your business size and needs
                            </p>
                        </div>
                        
                        <div className="grid md:grid-cols-3 gap-8">
                            {pricingPlans.map((plan, index) => (
                                <Card key={index} className={`relative ${plan.popular ? 'border-blue-500 shadow-lg' : 'border-gray-200'}`}>
                                    {plan.popular && (
                                        <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-blue-600">
                                            Most Popular
                                        </Badge>
                                    )}
                                    <CardHeader className="text-center">
                                        <CardTitle className="text-2xl">{plan.name}</CardTitle>
                                        <div className="text-4xl font-bold text-gray-900 mt-4">
                                            KSh {plan.price}
                                            <span className="text-lg font-normal text-gray-500">/{plan.period}</span>
                                        </div>
                                        <CardDescription>{plan.description}</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <ul className="space-y-3 mb-6">
                                            {plan.features.map((feature, idx) => (
                                                <li key={idx} className="flex items-center gap-3">
                                                    <CheckCircle className="w-5 h-5 text-green-600" />
                                                    <span className="text-gray-700">{feature}</span>
                                                </li>
                                            ))}
                                        </ul>
                                        <Button 
                                            className={`w-full ${plan.popular ? 'bg-blue-600 hover:bg-blue-700' : ''}`}
                                            variant={plan.popular ? 'default' : 'outline'}
                                            onClick={() => handleLogin(true)}
                                            disabled={isLoading}
                                        >
                                            {isLoading ? 'Loading...' : 'Start Free Trial'}
                                        </Button>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Testimonials */}
                <section id="testimonials" className="py-20 bg-white">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="text-center mb-16">
                            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                                Loved by businesses across Kenya
                            </h2>
                            <p className="text-xl text-gray-600">
                                Join thousands of business owners who trust PeakBooks
                            </p>
                        </div>
                        
                        <div className="grid md:grid-cols-3 gap-8">
                            {testimonials.map((testimonial, index) => (
                                <Card key={index} className="border-gray-200">
                                    <CardContent className="pt-6">
                                        <div className="flex items-center gap-1 mb-4">
                                            {[...Array(testimonial.rating)].map((_, i) => (
                                                <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                                            ))}
                                        </div>
                                        <p className="text-gray-700 mb-4 italic">
                                            "{testimonial.content}"
                                        </p>
                                        <div>
                                            <p className="font-semibold text-gray-900">{testimonial.name}</p>
                                            <p className="text-sm text-gray-500">{testimonial.company}</p>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </div>
                </section>

                {/* CTA Section */}
                <section className="py-20 bg-blue-600">
                    <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
                        <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
                            Ready to transform your business?
                        </h2>
                        <p className="text-xl text-blue-100 mb-8">
                            Join thousands of Kenyan businesses already using PeakBooks
                        </p>
                        <Button 
                            size="lg" 
                            onClick={() => handleLogin(true)}
                            disabled={isLoading}
                            className="bg-white text-blue-600 hover:bg-gray-50 px-8 py-3 text-lg"
                        >
                            {isLoading ? 'Loading...' : 'Start Your Free Trial Today'}
                            <ArrowRight className="w-5 h-5 ml-2" />
                        </Button>
                        <p className="text-sm text-blue-100 mt-4">
                            14-day free trial • No credit card required
                        </p>
                    </div>
                </section>
            </main>

            {/* Footer */}
            <footer className="bg-gray-900 text-gray-400 py-12">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid md:grid-cols-4 gap-8">
                        <div>
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                                    <Building2 className="w-5 h-5 text-white" />
                                </div>
                                <span className="text-white font-bold text-lg">PeakBooks</span>
                            </div>
                            <p className="text-sm">
                                The most powerful accounting software designed specifically for Kenyan businesses.
                            </p>
                        </div>
                        
                        <div>
                            <h4 className="text-white font-semibold mb-4">Product</h4>
                            <ul className="space-y-2 text-sm">
                                <li><a href="#features" className="hover:text-white">Features</a></li>
                                <li><a href="#pricing" className="hover:text-white">Pricing</a></li>
                                <li><a href="#testimonials" className="hover:text-white">Testimonials</a></li>
                            </ul>
                        </div>
                        
                        <div>
                            <h4 className="text-white font-semibold mb-4">Support</h4>
                            <ul className="space-y-2 text-sm">
                                <li><a href="#" className="hover:text-white">Help Center</a></li>
                                <li><a href="#" className="hover:text-white">Contact Us</a></li>
                            </ul>
                        </div>
                        
                        <div>
                            <h4 className="text-white font-semibold mb-4">Company</h4>
                            <ul className="space-y-2 text-sm">
                                <li><a href="#" className="hover:text-white">About</a></li>
                                <li><a href="#" className="hover:text-white">Blog</a></li>
                            </ul>
                        </div>
                    </div>
                    
                    <div className="border-t border-gray-800 mt-8 pt-8 flex flex-col md:flex-row justify-between items-center">
                        <p className="text-sm">© 2024 PeakBooks. All rights reserved.</p>
                        <div className="flex gap-4 text-sm mt-4 md:mt-0">
                            <a href="#" className="hover:text-white">Privacy Policy</a>
                            <a href="#" className="hover:text-white">Terms of Service</a>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    );
}