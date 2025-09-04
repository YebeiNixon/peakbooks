import React, { useState, useEffect } from 'react';
import { User } from '@/api/entities';
import QuickSetupWizard from '../components/onboarding/QuickSetupWizard';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { CompanyProfile } from '@/api/entities';

export default function OnboardingPage() {
    const [user, setUser] = useState(null);
    const [companyProfile, setCompanyProfile] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const currentUser = await User.me();
                setUser(currentUser);
                if (currentUser.company_id) {
                    const profiles = await CompanyProfile.filter({ company_id: currentUser.company_id });
                    if (profiles.length > 0) {
                        setCompanyProfile(profiles[0]);
                    }
                }
            } catch (error) {
                console.error("Failed to fetch user:", error);
                navigate('/login'); 
            } finally {
                setIsLoading(false);
            }
        };
        fetchUser();
    }, [navigate]);

    const handleOnboardingComplete = () => {
        navigate('/dashboard');
    };

    if (isLoading) {
        return (
            <div className="min-h-screen w-full flex items-center justify-center bg-neu-base">
                <Loader2 className="w-12 h-12 animate-spin text-neu-accent" />
            </div>
        );
    }
    
    // If company profile exists and has a name, they've likely onboarded.
    if (companyProfile?.company_name) {
         navigate('/dashboard');
         return null; // Render nothing while redirecting
    }

    return (
        <div className="min-h-screen bg-neu-base flex items-center justify-center p-4">
            <QuickSetupWizard user={user} onComplete={handleOnboardingComplete} />
        </div>
    );
}