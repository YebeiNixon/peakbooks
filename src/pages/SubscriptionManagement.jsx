import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, CheckCircle, XCircle, CreditCard, Power } from 'lucide-react';
import { Subscription, SubscriptionPlan, Payment } from '@/api/entities';
import { User } from '@/api/entities';
import { processPayment } from '@/api/functions';

const PlanCard = ({ plan, onSelectPlan, isCurrent, isProcessing }) => (
    <Card className={`neu-card flex flex-col ${isCurrent ? 'border-2 border-neu-accent' : ''}`}>
        <CardHeader>
            <div className="flex justify-between items-center">
                <CardTitle>{plan.name}</CardTitle>
                {isCurrent && <Badge className="neu-button border-0 text-neu-accent">Current Plan</Badge>}
            </div>
            <CardDescription>{plan.description}</CardDescription>
        </CardHeader>
        <CardContent className="flex-grow">
            <p className="text-3xl font-bold mb-4">
                KES {plan.price_monthly} <span className="text-sm font-normal text-neu-text-secondary">/month</span>
            </p>
            <ul className="space-y-2">
                {plan.features.map((feature, index) => (
                    <li key={index} className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-green-500" />
                        <span className="text-sm">{feature}</span>
                    </li>
                ))}
            </ul>
        </CardContent>
        <CardFooter>
            <Button
                className="w-full neu-button-interactive"
                onClick={() => onSelectPlan(plan.plan_id, plan.price_monthly)}
                disabled={isCurrent || isProcessing}
            >
                {isProcessing ? <Loader2 className="animate-spin mr-2"/> : (isCurrent ? 'Subscribed' : 'Choose Plan')}
            </Button>
        </CardFooter>
    </Card>
);

export default function SubscriptionManagement() {
    const [plans, setPlans] = useState([]);
    const [subscription, setSubscription] = useState(null);
    const [payments, setPayments] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isProcessing, setIsProcessing] = useState(false);
    const { toast } = useToast();

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        try {
            const [allPlans, user] = await Promise.all([SubscriptionPlan.list(), User.me()]);
            setPlans(allPlans);

            const userSubscriptions = await Subscription.filter({ user_email: user.email });
            if (userSubscriptions.length > 0) {
                setSubscription(userSubscriptions[0]);
                const userPayments = await Payment.filter({ subscription_id: userSubscriptions[0].id });
                setPayments(userPayments);
            }
        } catch (error) {
            console.error("Failed to fetch subscription data:", error);
            toast({ title: 'Error', description: 'Could not load subscription details.', variant: 'destructive' });
        } finally {
            setIsLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleSelectPlan = async (planId, amount) => {
        setIsProcessing(true);
        try {
            const { data } = await processPayment({
                planId,
                amount,
                action: 'create_checkout_session'
            });

            if (data.checkout_url) {
                window.location.href = data.checkout_url;
            } else {
                throw new Error("Could not retrieve checkout URL.");
            }
        } catch (error) {
            console.error("Payment processing error:", error);
            toast({ title: 'Payment Error', description: 'Failed to initiate payment. Please try again.', variant: 'destructive' });
            setIsProcessing(false);
        }
    };
    
    const handleCancelSubscription = async () => {
        if(!window.confirm("Are you sure you want to cancel your subscription? This action cannot be undone.")) return;
        
        setIsProcessing(true);
        try {
             await Subscription.update(subscription.id, { status: 'cancelled' });
             toast({ title: 'Subscription Cancelled', description: 'Your subscription has been cancelled.'});
             fetchData();
        } catch(error) {
            console.error("Failed to cancel subscription:", error);
            toast({ title: 'Error', description: 'Could not cancel subscription.', variant: 'destructive' });
        } finally {
            setIsProcessing(false);
        }
    };

    if (isLoading) {
        return <div className="p-6"><Loader2 className="animate-spin" /></div>;
    }

    return (
        <div className="p-4 md:p-6 space-y-6">
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle className="text-2xl font-bold text-neu-text-primary">Subscription & Billing</CardTitle>
                    <CardDescription>Manage your PeakBooks plan and view payment history.</CardDescription>
                </CardHeader>
                <CardContent>
                    {subscription ? (
                        <div className="space-y-4">
                            <h3 className="text-lg font-semibold">Your Current Plan</h3>
                             <div className="neu-inset p-4 rounded-lg flex justify-between items-center">
                                <div>
                                    <p className="font-bold text-xl">{subscription.plan_name}</p>
                                    <Badge className={subscription.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                                        {subscription.status}
                                    </Badge>
                                </div>
                                <div className="text-right">
                                    <p>Renews on: {new Date(subscription.next_billing_date).toLocaleDateString()}</p>
                                    <p className="text-sm text-neu-text-secondary">{subscription.billing_cycle}</p>
                                </div>
                             </div>
                             <Button variant="destructive" onClick={handleCancelSubscription} disabled={isProcessing}>
                                <Power className="w-4 h-4 mr-2"/>
                                Cancel Subscription
                             </Button>
                        </div>
                    ) : (
                        <div>
                            <h3 className="text-lg font-semibold mb-4">Choose Your Plan</h3>
                            <div className="grid md:grid-cols-3 gap-6">
                                {plans.map(plan => (
                                    <PlanCard
                                        key={plan.id}
                                        plan={plan}
                                        onSelectPlan={handleSelectPlan}
                                        isCurrent={subscription?.plan_id === plan.plan_id}
                                        isProcessing={isProcessing}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            <Card className="neu-card">
                <CardHeader>
                    <CardTitle>Payment History</CardTitle>
                </CardHeader>
                <CardContent>
                    {payments.length > 0 ? (
                         <ul className="space-y-2">
                            {payments.map(payment => (
                                <li key={payment.id} className="flex justify-between items-center p-3 neu-inset rounded-lg">
                                    <div className="flex items-center gap-3">
                                        {payment.status === 'completed' ? <CheckCircle className="w-5 h-5 text-green-500" /> : <XCircle className="w-5 h-5 text-red-500" />}
                                        <div>
                                            <p>KES {payment.amount}</p>
                                            <p className="text-xs text-neu-text-secondary">via {payment.payment_method}</p>
                                        </div>
                                    </div>
                                    <p className="text-sm">{new Date(payment.payment_date).toLocaleString()}</p>
                                </li>
                            ))}
                         </ul>
                    ) : (
                        <p className="text-neu-text-secondary">No payment history found.</p>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}