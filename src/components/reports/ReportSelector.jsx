import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
    FileText, 
    TrendingUp, 
    BarChart3, 
    DollarSign, 
    Users, 
    Package,
    Calculator,
    PieChart,
    Target,
    Clock
} from 'lucide-react';

const REPORT_CATEGORIES = {
    financial: {
        title: 'Financial Reports',
        icon: DollarSign,
        reports: [
            { id: 'profit_loss', name: 'Profit & Loss Statement', icon: TrendingUp },
            { id: 'balance_sheet', name: 'Balance Sheet', icon: BarChart3 },
            { id: 'cash_flow', name: 'Cash Flow Statement', icon: DollarSign },
            { id: 'trial_balance', name: 'Trial Balance', icon: Calculator }
        ]
    },
    ledger: {
        title: 'Ledger Reports',
        icon: FileText,
        reports: [
            { id: 'general_ledger', name: 'General Ledger', icon: FileText },
            { id: 'account_summary', name: 'Account Summary', icon: Calculator }
        ]
    },
    sales: {
        title: 'Sales Reports',
        icon: TrendingUp,
        reports: [
            { id: 'aged_receivables', name: 'Aged Receivables', icon: Clock },
            { id: 'sales_by_customer', name: 'Sales by Customer', icon: Users },
            { id: 'sales_by_item', name: 'Sales by Item', icon: Package }
        ]
    },
    purchases: {
        title: 'Purchase Reports',
        icon: Package,
        reports: [
            { id: 'aged_payables', name: 'Aged Payables', icon: Clock },
            { id: 'purchases_by_supplier', name: 'Purchases by Supplier', icon: Users },
            { id: 'expense_analysis', name: 'Expense Analysis', icon: PieChart }
        ]
    },
    analytics: {
        title: 'Analytics & KPIs',
        icon: BarChart3,
        reports: [
            { id: 'kpi_dashboard', name: 'KPI Dashboard', icon: Target },
            { id: 'financial_ratios', name: 'Financial Ratios', icon: Calculator },
            { id: 'advanced_ratio_analysis', name: 'Advanced Ratio Analysis', icon: BarChart3 },
            { id: 'budget_vs_actual', name: 'Budget vs Actual', icon: Target },
            { id: 'trend_analysis', name: 'Trend Analysis', icon: TrendingUp },
            { id: 'industry_benchmark', name: 'Industry Benchmarking', icon: BarChart3 }
        ]
    },
    payroll: {
        title: 'Payroll Reports',
        icon: Users,
        reports: [
            { id: 'payroll_summary', name: 'Payroll Summary', icon: Users },
            { id: 'employee_details', name: 'Employee Details Report', icon: FileText }
        ]
    }
};

export default function ReportSelector({ selectedReport, onReportSelect, className = "" }) {
    return (
        <div className={`space-y-6 ${className}`}>
            {Object.entries(REPORT_CATEGORIES).map(([categoryKey, category]) => (
                <Card key={categoryKey} className="neu-card">
                    <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-lg">
                            <category.icon className="w-5 h-5 text-neu-accent" />
                            {category.title}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {category.reports.map(report => (
                                <Button
                                    key={report.id}
                                    variant={selectedReport === report.id ? "default" : "outline"}
                                    className={`justify-start h-auto p-4 ${
                                        selectedReport === report.id 
                                            ? 'neu-button-interactive bg-neu-accent text-white' 
                                            : 'neu-button hover:neu-button-interactive'
                                    }`}
                                    onClick={() => onReportSelect(report.id)}
                                >
                                    <div className="flex items-center gap-3 w-full">
                                        <report.icon className="w-4 h-4 flex-shrink-0" />
                                        <span className="text-sm font-medium text-left">{report.name}</span>
                                    </div>
                                </Button>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}