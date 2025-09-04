import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Building2 } from 'lucide-react';

export default function BranchSelector({ branches = [], selectedBranch, onSelectBranch }) {
    // CRITICAL FIX: Add defensive programming for branches array
    const safeBranches = Array.isArray(branches) ? branches : [];
    
    // Don't render if no branches available
    if (safeBranches.length === 0) {
        return null;
    }

    // Get display name with null safety
    const getDisplayName = () => {
        if (selectedBranch === 'all') {
            return 'All Branches';
        }
        const branch = safeBranches.find(b => b && b.id === selectedBranch);
        return branch?.branch_name || 'Select Branch';
    };

    return (
        <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-neu-text-secondary" />
            <Select value={selectedBranch} onValueChange={onSelectBranch}>
                <SelectTrigger className="w-40 neu-button border-none">
                    <SelectValue placeholder={getDisplayName()}>
                        {getDisplayName()}
                    </SelectValue>
                </SelectTrigger>
                <SelectContent className="neu-card border-none">
                    <SelectItem value="all">All Branches</SelectItem>
                    {safeBranches.map(branch => {
                        // Additional safety check for each branch
                        if (!branch || !branch.id || !branch.branch_name) {
                            return null;
                        }
                        return (
                            <SelectItem key={branch.id} value={branch.id}>
                                {branch.branch_name}
                            </SelectItem>
                        );
                    })}
                </SelectContent>
            </Select>
        </div>
    );
}