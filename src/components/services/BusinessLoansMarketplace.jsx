import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { DollarSign, TrendingUp, Clock, Shield, CheckCircle2, AlertCircle } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { Invoice } from '@/api/entities';
import { Expense } from '@/api/entities';

export default function BusinessLoansMarketplace({ companyProfile }) {
    const [loanAmount, setLoanAmount] = useState('');
    const [loanPurpose, setLoanPurpose] = useState('');
    const [repaymentPeriod, setRepaymentPeriod] = useState('');
    const [creditScore, setCreditScore] = useState(null);
    const [loanOffers, setLoanOffers] = useState([]);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [applicationStatus, setApplicationStatus] = useState(null);
    const { toast } = useToast();

    useEffect(() => {
        calculateCreditScore();
    }, []);

    const calculateCreditScore = async () => {
        try {
            const [invoices, expenses] = await Promise.all([
                Invoice.list('-invoice_date', 100),
                Expense.list('-expense_date', 100)
            ]);

            // Calculate business health metrics
            const currentYear = new Date().getFullYear();
            const currentYearInvoices = invoices.filter(inv => 
                new Date(inv.invoice_date).getFullYear() === currentYear
            );
            const currentYearExpenses = expenses.filter(exp => 
                new Date(exp.expense_date).getFullYear() === currentYear
            );

            const totalRevenue = currentYearInvoices.reduce((sum, inv) => sum + (inv.total_amount || 0), 0);
            const totalExpenses = currentYearExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
            const profitMargin = totalRevenue > 0 ? ((totalRevenue - totalExpenses) / totalRevenue) * 100 : 0;
            
            // Simple credit scoring algorithm
            let score = 500; // Base score
            
            // Revenue factor
            if (totalRevenue > 1000000) score += 150;
            else if (totalRevenue > 500000) score += 100;
            else if (totalRevenue > 100000) score += 50;
            
            // Profit margin factor
            if (profitMargin > 20) score += 100;
            else if (profitMargin > 10) score += 50;
            else if (profitMargin < 0) score -= 100;
            
            // Business age (using invoice history)
            const oldestInvoice = invoices.reduce((oldest, inv) => 
                new Date(inv.invoice_date) < new Date(oldest.invoice_date) ? inv : oldest, 
                invoices[0] || { invoice_date: new Date().toISOString() }
            );
            const businessAgeMonths = Math.floor(
                (new Date() - new Date(oldestInvoice.invoice_date)) / (1000 * 60 * 60 * 24 * 30)
            );
            
            if (businessAgeMonths > 24) score += 100;
            else if (businessAgeMonths > 12) score += 50;
            else if (businessAgeMonths > 6) score += 25;
            
            // Payment consistency (paid invoices ratio)
            const paidInvoices = invoices.filter(inv => inv.status === 'paid').length;
            const paymentRatio = invoices.length > 0 ? (paidInvoices / invoices.length) * 100 : 0;
            
            if (paymentRatio > 90) score += 50;
            else if (paymentRatio > 75) score += 25;
            else if (paymentRatio < 50) score -= 50;
            
            // Cap score between 300-850
            score = Math.max(300, Math.min(850, Math.round(score)));
            
            let grade = 'D';
            if (score >= 750) grade = 'A+';
            else if (score >= 700) grade = 'A';
            else if (score >= 650) grade = 'B+';
            else if (score >= 600) grade = 'B';
            else if (score >= 550) grade = 'C+';
            else if (score >= 500) grade = 'C';
            
            setCreditScore({
                score,
                grade,
                totalRevenue,
                profitMargin,
                businessAgeMonths,
                paymentRatio,
                eligible: score >= 500,
                maxLoanAmount: Math.min(totalRevenue * 0.3, score * 1000) // 30% of revenue or score-based
            });

        } catch (error) {
            console.error('Error calculating credit score:', error);
        }
    };

    const analyzeLoanEligibility = () => {
        if (!loanAmount || !loanPurpose || !repaymentPeriod) {
            toast({
                title: "Missing Information",
                description: "Please fill in all loan details",
                variant: "destructive"
            });
            return;
        }

        setIsAnalyzing(true);
        
        // Simulate loan analysis
        setTimeout(() => {
            const requestedAmount = parseFloat(loanAmount);
            const maxEligible = creditScore?.maxLoanAmount || 0;
            
            const offers = [];
            
            if (creditScore?.score >= 650) {
                // Premium lender
                offers.push({
                    lender: 'PeakBooks Capital',
                    amount: Math.min(requestedAmount, maxEligible),
                    interestRate: 12,
                    processingFee: 2,
                    approvalTime: '24 hours',
                    features: ['No collateral required', 'Flexible repayment', 'Quick approval'],
                    recommended: true
                });
                
                // Partner bank
                offers.push({
                    lender: 'KCB Bank',
                    amount: Math.min(requestedAmount, maxEligible * 0.8),
                    interestRate: 15,
                    processingFee: 3,
                    approvalTime: '3-5 days',
                    features: ['Established bank', 'Lower rates for existing customers', 'Business relationship'],
                    recommended: false
                });
            }
            
            if (creditScore?.score >= 550) {
                // Alternative lender
                offers.push({
                    lender: 'SME Finance Plus',
                    amount: Math.min(requestedAmount, maxEligible * 0.6),
                    interestRate: 18,
                    processingFee: 4,
                    approvalTime: '2-3 days',
                    features: ['SME specialist', 'Flexible terms', 'Personal guarantee required'],
                    recommended: false
                });
            }
            
            if (creditScore?.score >= 450) {
                // Microfinance
                offers.push({
                    lender: 'Microfinance Solutions',
                    amount: Math.min(requestedAmount, 200000),
                    interestRate: 24,
                    processingFee: 5,
                    approvalTime: '1-2 days',
                    features: ['Fast approval', 'Small business focus', 'Group guarantee option'],
                    recommended: false
                });
            }
            
            setLoanOffers(offers);
            setIsAnalyzing(false);
            
            if (offers.length === 0) {
                toast({
                    title: "No Offers Available",
                    description: "Based on your credit profile, no loan offers are currently available. Continue building your business history.",
                    variant: "destructive"
                });
            } else {
                toast({
                    title: "Loan Offers Available!",
                    description: `Found ${offers.length} loan offers for your business`,
                    variant: "default"
                });
            }
        }, 3000);
    };

    const applyForLoan = (offer) => {
        setApplicationStatus({
            lender: offer.lender,
            amount: offer.amount,
            status: 'submitted',
            applicationId: `LOAN_${Date.now()}`
        });
        
        toast({
            title: "Application Submitted!",
            description: `Your loan application to ${offer.lender} has been submitted for review`,
            variant: "default"
        });
    };

    const getScoreColor = (score) => {
        if (score >= 700) return 'text-green-600';
        if (score >= 600) return 'text-blue-600';
        if (score >= 500) return 'text-yellow-600';
        return 'text-red-600';
    };

    const getGradeColor = (grade) => {
        if (grade.includes('A')) return 'bg-green-100 text-green-800';
        if (grade.includes('B')) return 'bg-blue-100 text-blue-800';
        if (grade.includes('C')) return 'bg-yellow-100 text-yellow-800';
        return 'bg-red-100 text-red-800';
    };

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-neu-accent" />
                    Business Loans Marketplace
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Credit Score Display */}
                {creditScore && (
                    <div className="neu-inset p-4 rounded-xl">
                        <div className="flex justify-between items-center mb-4">
                            <h4 className="font-medium text-neu-text-primary">
                                Your Credit Score
                            </h4>
                            <Badge className={getGradeColor(creditScore.grade)}>
                                Grade {creditScore.grade}
                            </Badge>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div className="text-center">
                                <div className={`text-3xl font-bold ${getScoreColor(creditScore.score)}`}>
                                    {creditScore.score}
                                </div>
                                <div className="text-xs text-neu-text-secondary">Credit Score</div>
                            </div>
                            <div className="text-center">
                                <div className="text-lg font-semibold text-neu-text-primary">
                                    KES {creditScore.maxLoanAmount.toLocaleString()}
                                </div>
                                <div className="text-xs text-neu-text-secondary">Max Eligible</div>
                            </div>
                            <div className="text-center">
                                <div className="text-lg font-semibold text-neu-text-primary">
                                    {creditScore.profitMargin.toFixed(1)}%
                                </div>
                                <div className="text-xs text-neu-text-secondary">Profit Margin</div>
                            </div>
                            <div className="text-center">
                                <div className="text-lg font-semibold text-neu-text-primary">
                                    {creditScore.businessAgeMonths} mo
                                </div>
                                <div className="text-xs text-neu-text-secondary">Business Age</div>
                            </div>
                        </div>

                        {!creditScore.eligible && (
                            <Alert className="mt-4 border-yellow-200 bg-yellow-50">
                                <AlertCircle className="h-4 w-4 text-yellow-600" />
                                <AlertDescription className="text-yellow-800">
                                    Your credit score is below the minimum threshold for most lenders. 
                                    Continue building your business history to improve your score.
                                </AlertDescription>
                            </Alert>
                        )}
                    </div>
                )}

                {/* Loan Application Form */}
                <div className="neu-inset p-4 rounded-xl">
                    <h4 className="font-medium text-neu-text-primary mb-4">
                        Loan Application
                    </h4>
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="text-sm font-medium text-neu-text-primary">
                                    Loan Amount (KES)
                                </label>
                                <Input
                                    type="number"
                                    value={loanAmount}
                                    onChange={(e) => setLoanAmount(e.target.value)}
                                    placeholder="Enter amount needed"
                                    className="neu-inset mt-1"
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-neu-text-primary">
                                    Repayment Period
                                </label>
                                <Select value={repaymentPeriod} onValueChange={setRepaymentPeriod}>
                                    <SelectTrigger className="neu-inset mt-1">
                                        <SelectValue placeholder="Select period" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="6">6 months</SelectItem>
                                        <SelectItem value="12">12 months</SelectItem>
                                        <SelectItem value="18">18 months</SelectItem>
                                        <SelectItem value="24">24 months</SelectItem>
                                        <SelectItem value="36">36 months</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        
                        <div>
                            <label className="text-sm font-medium text-neu-text-primary">
                                Loan Purpose
                            </label>
                            <Select value={loanPurpose} onValueChange={setLoanPurpose}>
                                <SelectTrigger className="neu-inset mt-1">
                                    <SelectValue placeholder="What will you use the loan for?" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="working_capital">Working Capital</SelectItem>
                                    <SelectItem value="inventory">Inventory Purchase</SelectItem>
                                    <SelectItem value="equipment">Equipment Purchase</SelectItem>
                                    <SelectItem value="expansion">Business Expansion</SelectItem>
                                    <SelectItem value="emergency">Emergency Funds</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        
                        <Button
                            onClick={analyzeLoanEligibility}
                            disabled={isAnalyzing || !creditScore?.eligible}
                            className="w-full neu-button-interactive"
                        >
                            {isAnalyzing ? (
                                <>
                                    <Clock className="w-4 h-4 mr-2 animate-spin" />
                                    Analyzing Your Eligibility...
                                </>
                            ) : (
                                <>
                                    <TrendingUp className="w-4 h-4 mr-2" />
                                    Find Loan Offers
                                </>
                            )}
                        </Button>
                    </div>
                </div>

                {/* Application Status */}
                {applicationStatus && (
                    <Alert className="border-blue-200 bg-blue-50">
                        <CheckCircle2 className="h-4 w-4 text-blue-600" />
                        <AlertDescription className="text-blue-800">
                            <strong>Application Status:</strong> Your loan application #{applicationStatus.applicationId} 
                            to {applicationStatus.lender} for KES {applicationStatus.amount.toLocaleString()} 
                            has been submitted and is under review.
                        </AlertDescription>
                    </Alert>
                )}

                {/* Loan Offers */}
                {loanOffers.length > 0 && (
                    <div className="space-y-4">
                        <h4 className="font-medium text-neu-text-primary">
                            Available Loan Offers
                        </h4>
                        {loanOffers.map((offer, index) => (
                            <div key={index} className={`neu-inset p-4 rounded-xl ${
                                offer.recommended ? 'ring-2 ring-neu-accent' : ''
                            }`}>
                                <div className="flex justify-between items-start mb-3">
                                    <div>
                                        <h5 className="font-semibold text-neu-text-primary flex items-center gap-2">
                                            {offer.lender}
                                            {offer.recommended && (
                                                <Badge className="bg-green-100 text-green-800">
                                                    <Shield className="w-3 h-3 mr-1" />
                                                    Recommended
                                                </Badge>
                                            )}
                                        </h5>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-lg font-bold text-neu-text-primary">
                                            KES {offer.amount.toLocaleString()}
                                        </div>
                                        <div className="text-sm text-neu-text-secondary">
                                            {offer.interestRate}% p.a.
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-3">
                                    <div className="neu-button p-2 rounded-lg text-center">
                                        <div className="text-sm font-medium text-neu-text-primary">
                                            {offer.interestRate}%
                                        </div>
                                        <div className="text-xs text-neu-text-secondary">Interest Rate</div>
                                    </div>
                                    <div className="neu-button p-2 rounded-lg text-center">
                                        <div className="text-sm font-medium text-neu-text-primary">
                                            {offer.processingFee}%
                                        </div>
                                        <div className="text-xs text-neu-text-secondary">Processing Fee</div>
                                    </div>
                                    <div className="neu-button p-2 rounded-lg text-center">
                                        <div className="text-sm font-medium text-neu-text-primary">
                                            {offer.approvalTime}
                                        </div>
                                        <div className="text-xs text-neu-text-secondary">Approval Time</div>
                                    </div>
                                </div>

                                <div className="mb-3">
                                    <div className="text-sm font-medium text-neu-text-primary mb-2">Features:</div>
                                    <div className="flex flex-wrap gap-2">
                                        {offer.features.map((feature, idx) => (
                                            <Badge key={idx} className="bg-blue-100 text-blue-800 text-xs">
                                                {feature}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>

                                <Button
                                    onClick={() => applyForLoan(offer)}
                                    disabled={applicationStatus?.lender === offer.lender}
                                    className="w-full neu-button-interactive"
                                >
                                    {applicationStatus?.lender === offer.lender ? (
                                        <>
                                            <CheckCircle2 className="w-4 h-4 mr-2" />
                                            Application Submitted
                                        </>
                                    ) : (
                                        <>
                                            <DollarSign className="w-4 h-4 mr-2" />
                                            Apply for This Loan
                                        </>
                                    )}
                                </Button>
                            </div>
                        ))}
                    </div>
                )}

                {/* Tips for improving credit score */}
                <div className="neu-inset p-4 rounded-xl">
                    <h4 className="font-medium text-neu-text-primary mb-3">
                        💡 Tips to Improve Your Credit Score:
                    </h4>
                    <ul className="text-sm text-neu-text-secondary space-y-2">
                        <li className="flex items-start gap-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
                            <span>Maintain consistent business revenue records</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                            <span>Keep track of all paid invoices for payment history</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <div className="w-2 h-2 bg-purple-500 rounded-full mt-2 flex-shrink-0"></div>
                            <span>Improve profit margins by optimizing expenses</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <div className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0"></div>
                            <span>Use PeakBooks consistently to build financial history</span>
                        </li>
                    </ul>
                </div>
            </CardContent>
        </Card>
    );
}