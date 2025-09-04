import React from 'react';
import { User } from '@/api/entities';
import { Subscription } from '@/api/entities';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Lock, Crown, Zap } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { createPageUrl } from '@/utils';

// Updated feature definitions - removed most limitations
export const FEATURE_LIMITS = {
    // Starter Plan - No quantity limits, just feature restrictions
    starter: {
        invoices_per_month: 999999, // Unlimited
        expenses_per_month: 999999, // Unlimited
        customers: 999999, // Unlimited
        suppliers: 999999, // Unlimited
        inventory_items: 999999, // Unlimited
        bank_accounts: 999999, // Unlimited
        employees: 0, // No payroll
        users: 1,
        features: {
            basic_reports: true,
            advanced_reports: false,
            multi_currency: false,
            recurring_invoices: false,
            payroll: false,
            ai_insights: false,
            api_access: false,
            forecasting: false,
            advanced_inventory: false,
            credit_notes: false,
            purchase_orders: false,
            audit_trail: true, // Now available in Starter
            custom_reports: false,
            loan_eligibility: false
        }
    },
    
    // Growth Plan - Unlimited quantities with more features
    growth: {
        invoices_per_month: 999999, // Unlimited
        expenses_per_month: 999999, // Unlimited
        customers: 999999, // Unlimited
        suppliers: 999999, // Unlimited
        inventory_items: 999999, // Unlimited
        bank_accounts: 999999, // Unlimited
        employees: 999999, // Unlimited payroll
        users: 3,
        features: {
            basic_reports: true,
            advanced_reports: true,
            multi_currency: true,
            recurring_invoices: true,
            payroll: true,
            ai_insights: true,
            api_access: false,
            forecasting: false,
            advanced_inventory: false,
            credit_notes: true,
            purchase_orders: true,
            audit_trail: true,
            custom_reports: false,
            loan_eligibility: false
        }
    },
    
    // Premium Plan - Everything unlimited
    premium: {
        invoices_per_month: 999999,
        expenses_per_month: 999999,
        customers: 999999,
        suppliers: 999999,
        inventory_items: 999999,
        bank_accounts: 999999,
        employees: 999999,
        users: 999999,
        features: {
            basic_reports: true,
            advanced_reports: true,
            multi_currency: true,
            recurring_invoices: true,
            payroll: true,
            ai_insights: true,
            api_access: true,
            forecasting: true,
            advanced_inventory: true,
            credit_notes: true,
            purchase_orders: true,
            audit_trail: true,
            custom_reports: true,
            loan_eligibility: true
        }
    }
};

export const FeatureGate = ({ 
    children, 
    feature, 
    requiredPlan = 'growth',
    fallbackComponent = null,
    showUpgradePrompt = true 
}) => {
    const [userSubscription, setUserSubscription] = React.useState(null);
    const [isLoading, setIsLoading] = React.useState(true);
    const { toast } = useToast();

    React.useEffect(() => {
        checkUserAccess();
    }, []);

    const checkUserAccess = async () => {
        try {
            const user = await User.me();
            const subscriptions = await Subscription.filter({ user_id: user.id });
            
            if (subscriptions.length > 0) {
                setUserSubscription(subscriptions[0]);
            }
        } catch (error) {
            console.error('Error checking feature access:', error);
        }
        setIsLoading(false);
    };

    const hasFeatureAccess = () => {
        if (!userSubscription || userSubscription.status === 'trial') {
            // Trial users get Growth plan features
            return FEATURE_LIMITS.growth.features[feature] || false;
        }

        const planName = userSubscription.plan_name.toLowerCase();
        const planLimits = FEATURE_LIMITS[planName];
        
        if (!planLimits) return false;
        return planLimits.features[feature] || false;
    };

    const handleUpgradeClick = () => {
        window.location.href = createPageUrl('SubscriptionManagement');
    };

    if (isLoading) {
        return <div className="neu-inset animate-pulse h-20 rounded-2xl"></div>;
    }

    if (hasFeatureAccess()) {
        return children;
    }

    if (fallbackComponent) {
        return fallbackComponent;
    }

    if (!showUpgradePrompt) {
        return null;
    }

    const planIcons = {
        growth: <Zap className="w-5 h-5 text-yellow-600" />,
        premium: <Crown className="w-5 h-5 text-purple-600" />
    };

    return (
        <div className="neu-card p-6 text-center space-y-4">
            <div className="w-16 h-16 neu-inset rounded-full flex items-center justify-center mx-auto">
                <Lock className="w-8 h-8 text-neu-text-secondary" />
            </div>
            
            <div>
                <h3 className="text-lg font-semibold text-neu-text-primary mb-2">
                    Premium Feature
                </h3>
                <p className="text-neu-text-secondary mb-4">
                    This feature requires the {requiredPlan.charAt(0).toUpperCase() + requiredPlan.slice(1)} plan or higher.
                </p>
                
                <Badge className="neu-button flex items-center gap-2 mb-4">
                    {planIcons[requiredPlan]}
                    {requiredPlan.charAt(0).toUpperCase() + requiredPlan.slice(1)} Plan Required
                </Badge>
            </div>
            
            <Button 
                onClick={handleUpgradeClick}
                className="neu-button-interactive px-6 py-3 font-medium"
            >
                Upgrade Now
            </Button>
        </div>
    );
};

export const useFeatureAccess = () => {
    const [subscription, setSubscription] = React.useState(null);
    const [isLoading, setIsLoading] = React.useState(true);

    React.useEffect(() => {
        loadSubscription();
    }, []);

    const loadSubscription = async () => {
        try {
            const user = await User.me();
            const subscriptions = await Subscription.filter({ user_id: user.id });
            
            if (subscriptions.length > 0) {
                setSubscription(subscriptions[0]);
            }
        } catch (error) {
            console.error('Error loading subscription:', error);
        }
        setIsLoading(false);
    };

    const hasFeature = (feature) => {
        if (!subscription || subscription.status === 'trial') {
            return FEATURE_LIMITS.growth.features[feature] || false;
        }

        const planName = subscription.plan_name.toLowerCase();
        const planLimits = FEATURE_LIMITS[planName];
        
        if (!planLimits) return false;
        return planLimits.features[feature] || false;
    };

    const getLimit = (limitType) => {
        if (!subscription || subscription.status === 'trial') {
            return FEATURE_LIMITS.growth[limitType] || 0;
        }

        const planName = subscription.plan_name.toLowerCase();
        const planLimits = FEATURE_LIMITS[planName];
        
        if (!planLimits) return 0;
        return planLimits[limitType] || 0;
    };

    return {
        subscription,
        isLoading,
        hasFeature,
        getLimit,
        currentPlan: subscription?.plan_name || 'trial'
    };
};