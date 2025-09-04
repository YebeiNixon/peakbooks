import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MobileCard } from './MobileAppShell';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  FileText, 
  Users, 
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowRight,
  Zap
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

// Quick Stats Cards for Mobile
const MobileQuickStats = ({ stats }) => {
  const statCards = [
    {
      title: 'Revenue',
      value: `KES ${stats.revenue?.toLocaleString() || '0'}`,
      change: '+12%',
      trend: 'up',
      icon: TrendingUp,
      color: 'text-green-600'
    },
    {
      title: 'Expenses', 
      value: `KES ${stats.expenses?.toLocaleString() || '0'}`,
      change: '-5%',
      trend: 'down',
      icon: TrendingDown, 
      color: 'text-red-600'
    },
    {
      title: 'Profit',
      value: `KES ${stats.profit?.toLocaleString() || '0'}`,
      change: '+8%',
      trend: 'up',
      icon: DollarSign,
      color: 'text-blue-600'
    },
    {
      title: 'Invoices',
      value: stats.invoices || '0',
      change: '+3',
      trend: 'up', 
      icon: FileText,
      color: 'text-purple-600'
    }
  ];

  return (
    <div className="grid grid-cols-2 gap-3 mb-6">
      {statCards.map((stat, index) => {
        const Icon = stat.icon;
        return (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <MobileCard className="text-center">
              <div className="flex items-center justify-between mb-2">
                <Icon className={`w-5 h-5 ${stat.color}`} />
                <Badge variant="secondary" className="text-xs">
                  {stat.change}
                </Badge>
              </div>
              <div className="text-lg font-bold text-gray-900 mb-1">
                {stat.value}
              </div>
              <div className="text-xs text-gray-500">
                {stat.title}
              </div>
            </MobileCard>
          </motion.div>
        );
      })}
    </div>
  );
};

// Mobile Cash Flow Chart
const MobileCashFlowChart = ({ data }) => {
  const maxValue = Math.max(...data.map(d => d.value));
  
  return (
    <MobileCard className="mb-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-900">Cash Flow</h3>
        <Button variant="ghost" size="sm">
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
      
      <div className="space-y-3">
        {data.slice(0, 5).map((item, index) => (
          <div key={index} className="flex items-center gap-3">
            <div className="text-xs text-gray-500 w-8">
              {item.month}
            </div>
            <div className="flex-1">
              <Progress 
                value={(item.value / maxValue) * 100} 
                className="h-2"
              />
            </div>
            <div className="text-sm font-medium text-gray-900 w-16 text-right">
              {item.value > 0 ? '+' : ''}{item.value.toLocaleString()}
            </div>
          </div>
        ))}
      </div>
    </MobileCard>
  );
};

// Recent Activity Feed
const RecentActivity = ({ activities }) => {
  const getActivityIcon = (type) => {
    const icons = {
      invoice: FileText,
      payment: DollarSign,
      expense: TrendingDown,
      customer: Users
    };
    return icons[type] || FileText;
  };

  const getActivityColor = (type) => {
    const colors = {
      invoice: 'text-blue-600',
      payment: 'text-green-600', 
      expense: 'text-red-600',
      customer: 'text-purple-600'
    };
    return colors[type] || 'text-gray-600';
  };

  return (
    <MobileCard className="mb-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-900">Recent Activity</h3>
        <Button variant="ghost" size="sm">
          View All
        </Button>
      </div>
      
      <div className="space-y-3">
        {activities.slice(0, 4).map((activity, index) => {
          const Icon = getActivityIcon(activity.type);
          return (
            <div key={index} className="flex items-center gap-3">
              <div className={`p-2 rounded-full bg-gray-50 ${getActivityColor(activity.type)}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-900 font-medium truncate">
                  {activity.title}
                </p>
                <p className="text-xs text-gray-500">
                  {activity.time}
                </p>
              </div>
              {activity.amount && (
                <div className="text-sm font-medium text-gray-900">
                  KES {activity.amount.toLocaleString()}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </MobileCard>
  );
};

// Smart Alerts
const SmartAlerts = ({ alerts }) => {
  const getAlertIcon = (type) => {
    const icons = {
      warning: AlertTriangle,
      success: CheckCircle2,
      info: Clock
    };
    return icons[type] || AlertTriangle;
  };

  const getAlertColor = (type) => {
    const colors = {
      warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
      success: 'bg-green-50 border-green-200 text-green-800',
      info: 'bg-blue-50 border-blue-200 text-blue-800'
    };
    return colors[type] || 'bg-gray-50 border-gray-200 text-gray-800';
  };

  if (!alerts.length) return null;

  return (
    <div className="mb-6">
      {alerts.slice(0, 2).map((alert, index) => {
        const Icon = getAlertIcon(alert.type);
        return (
          <motion.div
            key={index}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className={`border rounded-2xl p-4 mb-3 ${getAlertColor(alert.type)}`}
          >
            <div className="flex items-start gap-3">
              <Icon className="w-5 h-5 mt-0.5" />
              <div className="flex-1">
                <h4 className="font-medium mb-1">{alert.title}</h4>
                <p className="text-sm opacity-80">{alert.message}</p>
                {alert.action && (
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="mt-2 p-0 h-auto text-current font-medium"
                  >
                    {alert.action} <ArrowRight className="w-3 h-3 ml-1" />
                  </Button>
                )}
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
};

// Quick Actions Grid
const QuickActions = ({ onAction }) => {
  const actions = [
    { id: 'invoice', title: 'New Invoice', icon: FileText, color: 'bg-blue-600' },
    { id: 'expense', title: 'Add Expense', icon: TrendingDown, color: 'bg-red-600' },
    { id: 'customer', title: 'Add Customer', icon: Users, color: 'bg-green-600' },
    { id: 'report', title: 'View Reports', icon: Zap, color: 'bg-purple-600' }
  ];

  return (
    <div className="grid grid-cols-2 gap-3 mb-6">
      {actions.map((action) => {
        const Icon = action.icon;
        return (
          <motion.button
            key={action.id}
            whileTap={{ scale: 0.95 }}
            onClick={() => onAction(action.id)}
            className={`${action.color} text-white rounded-2xl p-4 text-left shadow-sm`}
          >
            <Icon className="w-6 h-6 mb-2" />
            <div className="text-sm font-medium">{action.title}</div>
          </motion.button>
        );
      })}
    </div>
  );
};

// Main Native Dashboard Component
export default function NativeDashboard() {
  const [stats, setStats] = useState({
    revenue: 125000,
    expenses: 85000, 
    profit: 40000,
    invoices: 12
  });

  const [cashFlowData] = useState([
    { month: 'Jan', value: 45000 },
    { month: 'Feb', value: 52000 },
    { month: 'Mar', value: -12000 },
    { month: 'Apr', value: 78000 },
    { month: 'May', value: 65000 },
  ]);

  const [recentActivities] = useState([
    {
      type: 'invoice',
      title: 'Invoice #INV-001 sent to John Doe',
      time: '2 hours ago',
      amount: 25000
    },
    {
      type: 'payment', 
      title: 'Payment received from Jane Smith',
      time: '4 hours ago',
      amount: 15000
    },
    {
      type: 'expense',
      title: 'Office supplies expense added',
      time: '1 day ago',
      amount: 5000
    },
    {
      type: 'customer',
      title: 'New customer: ABC Company',
      time: '2 days ago'
    }
  ]);

  const [alerts] = useState([
    {
      type: 'warning',
      title: 'Overdue Invoices',
      message: 'You have 3 invoices overdue totaling KES 45,000',
      action: 'Send Reminders'
    },
    {
      type: 'info', 
      title: 'VAT Return Due',
      message: 'Your monthly VAT return is due in 5 days',
      action: 'Prepare Return'
    }
  ]);

  const handleQuickAction = (actionId) => {
    switch (actionId) {
      case 'invoice':
        window.location.href = '/invoicing?action=create';
        break;
      case 'expense':
        window.location.href = '/expenses?action=create';
        break;
      case 'customer':
        window.location.href = '/invoicing?tab=customers&action=create';
        break;
      case 'report':
        window.location.href = '/reports';
        break;
    }
  };

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-2xl p-6"
      >
        <h2 className="text-xl font-bold mb-2">Good morning! 👋</h2>
        <p className="text-blue-100">Here's your business overview for today</p>
      </motion.div>

      {/* Smart Alerts */}
      <SmartAlerts alerts={alerts} />

      {/* Quick Stats */}
      <MobileQuickStats stats={stats} />

      {/* Quick Actions */}
      <QuickActions onAction={handleQuickAction} />

      {/* Cash Flow Chart */}
      <MobileCashFlowChart data={cashFlowData} />

      {/* Recent Activity */}
      <RecentActivity activities={recentActivities} />
    </div>
  );
}