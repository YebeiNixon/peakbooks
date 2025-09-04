
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Shield,
  BarChart,
  Settings as SettingsIcon,
  CreditCard as CreditCardIcon,
  DollarSign,
  Wallet,
  MessageSquare // Added MessageSquare icon
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { createPageUrl } from '@/utils';

// Admin Portal Components
import AdminUsersList from '@/components/admin-portal/AdminUsersList';
import AdminAnalytics from '@/components/admin-portal/AdminAnalytics';
import PlatformSettings from '@/components/admin-portal/PlatformSettings';
import AdminSubscriptionManager from '@/components/admin-portal/AdminSubscriptionManager';
import AdminPaymentOverview from '@/components/admin-portal/AdminPaymentOverview';
import LoanApplications from '@/components/admin-portal/LoanApplications';
import EWalletReviewSystem from '@/components/admin-portal/EWalletReviewSystem';
import AdminPeakAdvisorLogs from '@/components/admin-portal/AdminPeakAdvisorLogs'; // Added AdminPeakAdvisorLogs import
import { Home as HomeIcon } from 'lucide-react';

export default function AdminPortal() {
  const [activeTab, setActiveTab] = useState('analytics');
  const navigate = useNavigate();
  const { toast } = useToast();

  const tabs = [
    { id: 'analytics', label: 'Analytics', icon: BarChart },
    { id: 'users', label: 'Users', icon: Shield }, // Label changed from 'User Management'
    { id: 'advisor', label: 'Advisor Logs', icon: MessageSquare }, // New tab for Advisor Logs
    { id: 'ewallet', label: 'eWallet', icon: Wallet }, // Label changed from 'eWallet Reviews'
    { id: 'loans', label: 'Loans', icon: DollarSign }, // Label changed from 'Loan Applications'
    { id: 'subscriptions', label: 'Subscriptions', icon: CreditCardIcon },
    { id: 'payments', label: 'Payments', icon: CreditCardIcon },
    { id: 'settings', label: 'Settings', icon: SettingsIcon }, // Label changed from 'Platform Settings'
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'analytics': return <AdminAnalytics />;
      case 'users': return <AdminUsersList />;
      case 'advisor': return <AdminPeakAdvisorLogs />; // Render AdminPeakAdvisorLogs for 'advisor' tab
      case 'ewallet': return <EWalletReviewSystem />;
      case 'loans': return <LoanApplications />;
      case 'subscriptions': return <AdminSubscriptionManager />;
      case 'payments': return <AdminPaymentOverview />;
      case 'settings': return <PlatformSettings />;
      default: return <AdminAnalytics />;
    }
  };

  return (
    <div className="min-h-screen bg-neu-base">
      {/* Neumorphic Admin Header */}
      <div className="neu-card mx-4 mt-4 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 neu-button rounded-2xl flex items-center justify-center">
              <Shield className="w-8 h-8 text-neu-accent" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-neu-text-primary">PeakBooks Admin Portal</h1>
              <p className="text-neu-text-secondary">Platform Management & Analytics</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Badge className="neu-button text-neu-accent border-0">
              Platform Admin
            </Badge>
            <Button
              variant="outline"
              onClick={() => navigate(createPageUrl('Dashboard'))}
              className="neu-button border-0"
            >
              <HomeIcon className="w-4 h-4 mr-2" />
              Open Business App
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6 space-y-8">
        {/* Admin Tabs */}
        <div className="neu-card p-2">
          <Tabs defaultValue={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-8 neu-inset rounded-2xl p-2"> {/* Changed grid-cols-7 to grid-cols-8 */}
              {tabs.map((tab) => (
                <TabsTrigger
                  key={tab.id}
                  value={tab.id}
                  className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all flex items-center gap-2"
                >
                  <tab.icon className="h-4 w-4" />
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>

            {/* Render content based on activeTab */}
            <TabsContent value={activeTab} className="mt-6">
              {renderContent()}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
