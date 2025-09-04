
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { CompanyProfile } from '@/api/entities';
import { User } from '@/api/entities'; // Assuming User entity is available for fetching current user
import { Branch } from '@/api/entities'; // Assuming Branch entity is available for fetching branches
import { Target, Loader2, Building2 } from "lucide-react"; // Added Building2 icon

/**
 * ITEM 18: Enhanced budget settings with branch-specific budgets
 */
export default function BudgetSettings() {
    const [companyProfile, setCompanyProfile] = useState(null);
    const [branches, setBranches] = useState([]);
    const [budgets, setBudgets] = useState({
        company: {
            monthly: { revenue: 0, expenses: 0, staff: 0 },
            quarterly: { revenue: 0, expenses: 0, staff: 0 },
            annual: { revenue: 0, expenses: 0, staff: 0 }
        },
        branches: {}
    });
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch current user to get their email for filtering company profiles
                const user = await User.me();
                // Filter company profiles by the user who created them
                const profiles = await CompanyProfile.filter({ created_by: user.email });
                if (profiles.length > 0) {
                    const currentCompanyProfile = profiles[0];
                    setCompanyProfile(currentCompanyProfile);

                    // Load branches associated with this company profile
                    const companyBranches = await Branch.filter({ company_id: currentCompanyProfile.id });
                    setBranches(companyBranches);

                    // Load existing budgets, merging with default structure
                    const existingBudgets = currentCompanyProfile.budgets || {};

                    // Ensure all periods and types (revenue, expenses, staff) are initialized for company budget
                    const initialCompanyBudgets = {
                        monthly: { revenue: 0, expenses: 0, staff: 0, ...existingBudgets.company?.monthly },
                        quarterly: { revenue: 0, expenses: 0, staff: 0, ...existingBudgets.company?.quarterly },
                        annual: { revenue: 0, expenses: 0, staff: 0, ...existingBudgets.company?.annual }
                    };

                    // Initialize branch budgets, ensuring each existing branch has an entry
                    const initialBranchBudgets = {};
                    companyBranches.forEach(branch => {
                        initialBranchBudgets[branch.id] = {
                            monthly: { revenue: 0, expenses: 0, staff: 0, ...existingBudgets.branches?.[branch.id]?.monthly },
                            quarterly: { revenue: 0, expenses: 0, staff: 0, ...existingBudgets.branches?.[branch.id]?.quarterly },
                            annual: { revenue: 0, expenses: 0, staff: 0, ...existingBudgets.branches?.[branch.id]?.annual }
                        };
                    });
                    // Also include any existing branch budgets that might not have a corresponding branch fetched (e.g., deleted branches)
                    // Or simply rely on the fetched branches for initialisation to avoid displaying budgets for non-existent branches.
                    // For robustness, could merge with existingBudgets.branches, but new branches won't have initial values.
                    // The current approach ensures only fetched branches get initial values, and existing values for those branches are preserved.
                    // For deleted branches, their budgets will simply not be displayed or saved.

                    setBudgets({
                        company: initialCompanyBudgets,
                        branches: initialBranchBudgets
                    });
                }
            } catch (error) {
                console.error("Error fetching budget data:", error);
                toast({ title: "Error", description: "Could not load budget data. " + error.message, variant: "destructive" });
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, []);

    const handleCompanyBudgetChange = (period, type, value) => {
        setBudgets(prev => ({
            ...prev,
            company: {
                ...prev.company,
                [period]: {
                    ...prev.company[period],
                    [type]: Number(value) || 0
                }
            }
        }));
    };

    const handleBranchBudgetChange = (branchId, period, type, value) => {
        setBudgets(prev => ({
            ...prev,
            branches: {
                ...prev.branches,
                [branchId]: {
                    ...prev.branches[branchId], // Preserve existing periods for this branch
                    [period]: {
                        ...(prev.branches[branchId]?.[period] || { revenue: 0, expenses: 0, staff: 0 }), // Ensure period object exists with defaults
                        [type]: Number(value) || 0
                    }
                }
            }
        }));
    };

    const handleSave = async () => {
        if (!companyProfile) {
            toast({ title: "Error", description: "No company profile found.", variant: "destructive" });
            return;
        }
        setIsSaving(true);
        try {
            await CompanyProfile.update(companyProfile.id, { budgets });
            toast({ title: "Success", description: "Budget targets saved successfully." });
        } catch (error) {
            console.error("Error saving budgets:", error);
            toast({ title: "Error", description: "Failed to save budgets. " + error.message, variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    };

    if (isLoading) {
        return <div>Loading budget settings...</div>;
    }

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Target className="w-5 h-5 text-neu-accent" />
                    Enhanced Budget Management
                </CardTitle>
                <CardDescription>
                    Set revenue goals, expense limits, and staffing targets for your company and individual branches.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-8">
                {/* Company-wide Budgets */}
                <div>
                    <h3 className="text-xl font-semibold text-neu-text-primary mb-4">Company-wide Budgets</h3>
                    {['monthly', 'quarterly', 'annual'].map(period => (
                        <div key={period} className="p-4 neu-inset rounded-lg mb-4">
                            <h4 className="font-semibold text-lg capitalize text-neu-text-primary mb-4">{period} Budget</h4>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="text-sm font-medium text-neu-text-primary mb-2 block">
                                        Revenue Target (KES)
                                    </label>
                                    <Input
                                        type="number"
                                        value={budgets.company[period]?.revenue || ''}
                                        onChange={(e) => handleCompanyBudgetChange(period, 'revenue', e.target.value)}
                                        className="neu-inset border-none"
                                    />
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-neu-text-primary mb-2 block">
                                        Expense Limit (KES)
                                    </label>
                                    <Input
                                        type="number"
                                        value={budgets.company[period]?.expenses || ''}
                                        onChange={(e) => handleCompanyBudgetChange(period, 'expenses', e.target.value)}
                                        className="neu-inset border-none"
                                    />
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-neu-text-primary mb-2 block">
                                        Staff Target (Count)
                                    </label>
                                    <Input
                                        type="number"
                                        value={budgets.company[period]?.staff || ''}
                                        onChange={(e) => handleCompanyBudgetChange(period, 'staff', e.target.value)}
                                        className="neu-inset border-none"
                                    />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Branch-specific Budgets */}
                {branches.length > 0 && (
                    <div>
                        <h3 className="text-xl font-semibold text-neu-text-primary mb-4">Branch-specific Budgets</h3>
                        {branches.map(branch => (
                            <div key={branch.id} className="p-4 neu-card rounded-lg mb-6">
                                <h4 className="font-semibold text-lg text-neu-text-primary mb-4 flex items-center gap-2">
                                    <Building2 className="w-5 h-5" />
                                    {branch.branch_name} ({branch.branch_code})
                                </h4>

                                {['monthly', 'quarterly', 'annual'].map(period => (
                                    <div key={period} className="p-3 neu-inset rounded-lg mb-3">
                                        <h5 className="font-medium capitalize text-neu-text-primary mb-3">{period} Targets</h5>
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                            <div>
                                                <label className="text-xs font-medium text-neu-text-secondary mb-1 block">
                                                    Revenue (KES)
                                                </label>
                                                <Input
                                                    type="number"
                                                    value={budgets.branches[branch.id]?.[period]?.revenue || ''}
                                                    onChange={(e) => handleBranchBudgetChange(branch.id, period, 'revenue', e.target.value)}
                                                    className="neu-inset border-none text-sm"
                                                />
                                            </div>
                                            <div>
                                                <label className="text-xs font-medium text-neu-text-secondary mb-1 block">
                                                    Expenses (KES)
                                                </label>
                                                <Input
                                                    type="number"
                                                    value={budgets.branches[branch.id]?.[period]?.expenses || ''}
                                                    onChange={(e) => handleBranchBudgetChange(branch.id, period, 'expenses', e.target.value)}
                                                    className="neu-inset border-none text-sm"
                                                />
                                            </div>
                                            <div>
                                                <label className="text-xs font-medium text-neu-text-secondary mb-1 block">
                                                    Staff Target
                                                </label>
                                                <Input
                                                    type="number"
                                                    value={budgets.branches[branch.id]?.[period]?.staff || ''}
                                                    onChange={(e) => handleBranchBudgetChange(branch.id, period, 'staff', e.target.value)}
                                                    className="neu-inset border-none text-sm"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                )}

                <div className="flex justify-end pt-4">
                    <Button onClick={handleSave} disabled={isSaving} className="neu-button-interactive">
                        {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Save All Budgets
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}
