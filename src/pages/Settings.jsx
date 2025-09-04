
import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/use-toast';
import { CompanyProfile as CompanyProfileEntity } from '@/api/entities';
import { User } from '@/api/entities';
import CompanyIDService from '../components/services/CompanyIDService';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';

// Import all settings components
import CompanyProfileSettings from '../components/settings/CompanyProfile';
import UserManagement from '../components/settings/UserManagement';
import RolesAndPermissions from '../components/settings/RolesAndPermissions';
import BankAccountsTab from '../components/settings/BankAccountsTab';
import BranchManagement from '../components/branches/BranchManagement';
import BudgetSettings from '../components/settings/BudgetSettings';
import SecuritySettings from '../components/settings/SecuritySettings';
import AdvancedSettings from '../components/settings/AdvancedSettings'; // Added AdvancedSettings import

export default function SettingsPage() {
    const [profile, setProfile] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();
    const navigate = useNavigate();

    const loadProfile = useCallback(async () => {
        setIsLoading(true);
        try {
            const user = await User.me();
            if (user && user.company_id) {
                const profiles = await CompanyProfileEntity.filter({ company_id: user.company_id });
                if (profiles.length > 0) {
                    setProfile(profiles[0]);
                } else {
                    // Updated console.warn message
                    console.warn("User has company_id but no profile record. Allowing creation.");
                    setProfile({}); 
                }
            } else {
                setProfile({});
            }
        } catch (error) {
            console.error("Failed to load settings data:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not load your settings.' });
        } finally {
            setIsLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        loadProfile();
    }, [loadProfile]);

    const handleSaveProfile = async (updatedProfileData) => {
        setIsSaving(true);
        try {
            const user = await User.me();
            const isNewProfile = !profile?.id;

            if (isNewProfile) {
                const companyId = user.company_id || await CompanyIDService.generateNextCompanyID();
                
                const profileToCreate = {
                    ...updatedProfileData,
                    company_id: companyId,
                    referral_code: `REF-${companyId}`,
                    base_currency: updatedProfileData.base_currency || 'KES', // Ensure default KES
                    country_of_operation: updatedProfileData.country_of_operation || 'KE', // Added country_of_operation
                };
                
                const newProfile = await CompanyProfileEntity.create(profileToCreate); // Renamed savedProfile to newProfile
                
                // CRITICAL STEP: Link the new company_id to the user record
                if (!user.company_id) {
                    await User.updateMyUserData({ company_id: newProfile.company_id });
                }
                
                setProfile(newProfile); // Update local state with newProfile

                toast({
                    title: "Welcome to PeakBooks!",
                    description: "Your company is set up. The app will now reload to apply your new settings.",
                    duration: 5000
                });

                // Force a reload to ensure the entire app state (especially Layout) is refreshed
                setTimeout(() => window.location.reload(), 2000);

            } else {
                // Updating an existing profile
                const { id, ...dataToUpdate } = updatedProfileData; // Destructure to get dataToUpdate
                // CRITICAL FIX: Use profile.id for update and then reload profile from DB
                await CompanyProfileEntity.update(profile.id, dataToUpdate); // Updated to use profile.id
                // Removed previous setProfile(savedProfile);
                toast({ title: 'Success', description: 'Company profile updated successfully. Refreshing data...' }); // Updated toast message
                await loadProfile(); // CRITICAL FIX: Reload profile from DB to ensure UI consistency
            }
        } catch (error) {
            console.error("Failed to save profile:", error);
            const errorMessage = error.response?.data?.error || error.message || 'Could not save your profile.';
            toast({
                variant: 'destructive',
                title: 'Save Failed',
                description: errorMessage,
            });
        } finally {
            setIsSaving(false);
        }
    };

    if (isLoading) {
        return (
            <div className="p-6">
                <Card className="neu-card animate-pulse">
                    <CardHeader><div className="h-8 bg-gray-300 rounded w-1/3"></div></CardHeader>
                    <CardContent><div className="h-40 bg-gray-300 rounded"></div></CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="p-4 md:p-6 space-y-6">
            <Card className="neu-card overflow-hidden">
                <CardHeader>
                    <CardTitle className="text-2xl font-bold text-neu-text-primary">Settings</CardTitle>
                    <CardDescription className="text-neu-text-secondary">
                        Manage your company profile, users, and application settings.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Tabs defaultValue="profile" className="w-full">
                        {/* Updated grid-cols from 7 to 8 to accommodate the new tab */}
                        <TabsList className="grid w-full grid-cols-3 md:grid-cols-8 neu-inset p-1 rounded-2xl">
                            <TabsTrigger value="profile">Profile</TabsTrigger>
                            <TabsTrigger value="users" disabled={!profile?.id}>Users</TabsTrigger>
                            <TabsTrigger value="roles" disabled={!profile?.id}>Roles</TabsTrigger>
                            <TabsTrigger value="security" disabled={!profile?.id}>Security</TabsTrigger>
                            <TabsTrigger value="banking" disabled={!profile?.id}>Banking</TabsTrigger>
                            <TabsTrigger value="branches" disabled={!profile?.id}>Branches</TabsTrigger>
                            <TabsTrigger value="budgets" disabled={!profile?.id}>Budgets</TabsTrigger>
                            <TabsTrigger value="advanced" disabled={!profile?.id}>Advanced</TabsTrigger> {/* New Advanced tab */}
                        </TabsList>
                        
                        <div className="pt-6">
                            <TabsContent value="profile">
                                <CompanyProfileSettings 
                                    profile={profile} 
                                    onSave={handleSaveProfile} 
                                    isSaving={isSaving}
                                />
                            </TabsContent>
                            <TabsContent value="users">
                                <UserManagement profile={profile} />
                            </TabsContent>
                            <TabsContent value="roles">
                                <RolesAndPermissions />
                            </TabsContent>
                             <TabsContent value="security">
                                <SecuritySettings />
                            </TabsContent>
                            <TabsContent value="banking">
                                <BankAccountsTab />
                            </TabsContent>
                            <TabsContent value="branches">
                                <BranchManagement />
                            </TabsContent>
                            <TabsContent value="budgets">
                                <BudgetSettings />
                            </TabsContent>
                            <TabsContent value="advanced"> {/* New Advanced tab content */}
                                <AdvancedSettings />
                            </TabsContent>
                        </div>
                    </Tabs>
                </CardContent>
            </Card>
        </div>
    );
}
