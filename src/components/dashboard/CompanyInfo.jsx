import React, { useState, useEffect } from 'react';
import { User } from '@/api/entities';
import { CompanyProfile } from '@/api/entities';
import { Badge } from '@/components/ui/badge';
import { Building2 } from 'lucide-react';

export default function CompanyInfo() {
    const [user, setUser] = useState(null);
    const [companyProfile, setCompanyProfile] = useState(null);

    useEffect(() => {
        const loadCompanyInfo = async () => {
            try {
                const currentUser = await User.me();
                setUser(currentUser);

                if (currentUser?.company_id) {
                    const profiles = await CompanyProfile.filter({ 
                        company_id: currentUser.company_id 
                    });
                    if (profiles.length > 0) {
                        setCompanyProfile(profiles[0]);
                    }
                }
            } catch (error) {
                console.error('Error loading company info:', error);
            }
        };

        loadCompanyInfo();
    }, []);

    if (!user || !companyProfile) return null;

    return (
        <div className="flex items-center gap-3 bg-white/80 backdrop-blur-sm rounded-lg p-3 shadow-sm">
            <Building2 className="w-5 h-5 text-neu-text-secondary" />
            <div>
                <div className="font-medium text-neu-text-primary text-sm">
                    {companyProfile.company_name}
                </div>
                <Badge variant="outline" className="text-xs">
                    ID: {user.company_id?.slice(-8)}
                </Badge>
            </div>
        </div>
    );
}