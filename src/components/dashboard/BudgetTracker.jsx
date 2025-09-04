import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Target } from "lucide-react";

export default function BudgetTracker({ companyProfile, selectedBranch, branches = [], revenue = 0, expenses = 0 }) {
    // CRITICAL FIX: Add defensive checks for all parameters
    const safeCompanyProfile = companyProfile || {};
    const safeBranches = Array.isArray(branches) ? branches : [];
    const safeRevenue = typeof revenue === 'number' ? revenue : 0;
    const safeExpenses = typeof expenses === 'number' ? expenses : 0;
    
    if (!safeCompanyProfile.budgets) {
        return (
            <div className="neu-card p-4 h-full flex flex-col items-center justify-center text-center">
                <Target className="w-10 h-10 text-neu-text-secondary mb-2" />
                <h3 className="font-semibold text-neu-text-primary">Set Your Budget</h3>
                <p className="text-sm text-neu-text-secondary">Go to Settings to set monthly financial goals.</p>
            </div>
        );
    }

    const getBranchBudget = () => {
        if (selectedBranch === 'all') {
            // Aggregate all branch budgets
            return Object.values(safeCompanyProfile.budgets || {}).reduce((acc, branchBudget) => {
                const monthlyBudget = branchBudget?.monthly || {};
                acc.revenue += monthlyBudget.revenue || 0;
                acc.expenses += monthlyBudget.expenses || 0;
                return acc;
            }, { revenue: 0, expenses: 0 });
        }
        const branchBudgets = safeCompanyProfile.budgets || {};
        return branchBudgets[selectedBranch]?.monthly || { revenue: 0, expenses: 0 };
    };
    
    const budget = getBranchBudget();
    const revenueTarget = budget.revenue || 0;
    const expenseTarget = budget.expenses || 0;

    const revenueProgress = revenueTarget > 0 ? (safeRevenue / revenueTarget) * 100 : 0;
    const expenseProgress = expenseTarget > 0 ? (safeExpenses / expenseTarget) * 100 : 0;
    
    const branchName = selectedBranch === 'all' 
        ? 'All Branches' 
        : safeBranches.find(b => b && b.id === selectedBranch)?.branch_name || 'Selected Branch';

    const ProgressBar = ({ label, value, target, progress, colorClass }) => (
        <div>
            <div className="flex justify-between items-baseline mb-1">
                <span className="text-sm font-medium text-neu-text-primary">{label}</span>
                <span className="text-xs text-neu-text-secondary">
                    KES {(value || 0).toLocaleString()} / KES {(target || 0).toLocaleString()}
                </span>
            </div>
            <div className="w-full bg-gray-200 neu-inset rounded-full h-2.5">
                <div 
                    className={`${colorClass} h-2.5 rounded-full`} 
                    style={{ width: `${Math.min(progress || 0, 100)}%` }}
                ></div>
            </div>
        </div>
    );

    return (
        <Card className="neu-card h-full">
            <CardHeader>
                <CardTitle className="text-lg text-neu-text-primary">Monthly Budget Tracker</CardTitle>
                <CardDescription className="text-neu-text-secondary">{branchName}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <ProgressBar 
                    label="Revenue"
                    value={safeRevenue}
                    target={revenueTarget}
                    progress={revenueProgress}
                    colorClass="bg-gradient-to-r from-green-400 to-green-600"
                />
                <ProgressBar 
                    label="Expenses"
                    value={safeExpenses}
                    target={expenseTarget}
                    progress={expenseProgress}
                    colorClass={expenseProgress > 100 ? "bg-gradient-to-r from-red-400 to-red-600" : "bg-gradient-to-r from-blue-400 to-blue-600"}
                />
            </CardContent>
        </Card>
    );
}