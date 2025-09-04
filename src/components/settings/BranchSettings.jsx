import React from 'react';
import BranchManagement from '../branches/BranchManagement';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Building2, Crown } from 'lucide-react';

export default function BranchSettings() {
    return (
        <div className="space-y-6">
            <Card className="neu-card border-0">
                <CardHeader>
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 neu-button rounded-xl flex items-center justify-center">
                            <Building2 className="w-6 h-6 text-neu-accent" />
                        </div>
                        <div>
                            <CardTitle className="text-neu-text-primary flex items-center gap-2">
                                Multi-Branch Management
                                <Badge className="neu-button flex items-center gap-1">
                                    <Crown className="w-3 h-3" />
                                    Premium
                                </Badge>
                            </CardTitle>
                            <p className="text-neu-text-secondary text-sm mt-1">
                                Manage multiple business locations with centralized reporting and user access controls
                            </p>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        <div className="neu-inset p-4 rounded-xl">
                            <h4 className="font-semibold text-neu-text-primary mb-2">Features Included:</h4>
                            <ul className="text-sm text-neu-text-secondary space-y-1">
                                <li>• Create up to 5 branches per company</li>
                                <li>• Branch-specific financial reporting</li>
                                <li>• Consolidated multi-branch reports</li>
                                <li>• Granular user access permissions per branch</li>
                                <li>• Branch-level transaction management</li>
                                <li>• Centralized admin control panel</li>
                            </ul>
                        </div>
                        
                        <BranchManagement />
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}