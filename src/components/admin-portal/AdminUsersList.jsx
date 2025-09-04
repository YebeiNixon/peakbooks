import React, { useState, useEffect, useCallback } from 'react';
import { User } from '@/api/entities';
import { CompanyProfile } from '@/api/entities';
import { Subscription } from '@/api/entities';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { Search, Eye, Trash2, Loader2, AlertTriangle, UserX } from 'lucide-react';
import { format } from 'date-fns';
import CompanyIDService from '../services/CompanyIDService';

export default function AdminUsersList() {
    const [users, setUsers] = useState([]);
    const [subscriptions, setSubscriptions] = useState([]);
    const [companyProfiles, setCompanyProfiles] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isDeletingUser, setIsDeletingUser] = useState(null);
    const { toast } = useToast();

    const loadData = useCallback(async () => {
        setIsLoading(true);
        try {
            const [allUsers, allSubscriptions, allCompanies] = await Promise.all([
                User.list(),
                Subscription.list(),
                CompanyProfile.list()
            ]);
            
            setUsers(allUsers || []);
            setSubscriptions(allSubscriptions || []);
            setCompanyProfiles(allCompanies || []);
        } catch (error) {
            console.error('Error loading admin data:', error);
            toast({
                title: 'Error',
                description: 'Failed to load user data.',
                variant: 'destructive'
            });
        }
        setIsLoading(false);
    }, [toast]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const handleDeleteUser = async (user) => {
        if (!window.confirm(`Are you sure you want to delete ${user.full_name || user.email}? This will permanently delete ALL their data including company profile, invoices, expenses, and transactions. This action cannot be undone.`)) {
            return;
        }

        setIsDeletingUser(user.id);
        try {
            // Delete user record - this should cascade to delete all related data
            await User.delete(user.id);
            
            toast({
                title: 'User Deleted',
                description: `${user.full_name || user.email} and all their data has been permanently deleted.`,
                variant: 'destructive'
            });
            
            loadData(); // Refresh the data
        } catch (error) {
            console.error('Error deleting user:', error);
            toast({
                title: 'Delete Failed',
                description: `Could not delete user: ${error.message}`,
                variant: 'destructive'
            });
        } finally {
            setIsDeletingUser(null);
        }
    };

    const handleFixUserData = async (user) => {
        try {
            // Generate company ID if missing
            const companyId = user.company_id || await CompanyIDService.generateNextCompanyID();
            
            // Update user with company ID and default premium plan
            await User.update(user.id, {
                company_id: companyId,
                app_role: user.app_role || 'Director'
            });

            // Create company profile if missing
            const existingProfile = companyProfiles.find(cp => cp.company_id === companyId);
            if (!existingProfile) {
                await CompanyProfile.create({
                    company_id: companyId,
                    company_name: user.full_name ? `${user.full_name}'s Company` : 'New Company',
                    created_by: user.email
                });
            }

            // Create default premium subscription if missing
            const existingSubscription = subscriptions.find(s => s.user_email === user.email);
            if (!existingSubscription) {
                const trialEndDate = new Date();
                trialEndDate.setDate(trialEndDate.getDate() + 14); // 14-day trial

                await Subscription.create({
                    company_id: companyId,
                    user_email: user.email,
                    plan_id: 'premium',
                    plan_name: 'premium',
                    status: 'trial',
                    start_date: new Date().toISOString().split('T')[0],
                    trial_end_date: trialEndDate.toISOString().split('T')[0],
                    billing_cycle: 'monthly'
                });
            }

            toast({
                title: 'User Fixed',
                description: `${user.full_name || user.email} has been updated with company ID and premium trial.`
            });
            
            loadData();
        } catch (error) {
            console.error('Error fixing user data:', error);
            toast({
                title: 'Fix Failed',
                description: `Could not fix user data: ${error.message}`,
                variant: 'destructive'
            });
        }
    };

    const filteredUsers = users.filter(user =>
        user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.full_name?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const getUserCompany = (user) => {
        return companyProfiles.find(cp => cp.company_id === user.company_id);
    };

    const getUserSubscription = (user) => {
        return subscriptions.find(s => s.user_email === user.email);
    };

    const hasDataIssues = (user) => {
        return !user.company_id || !getUserSubscription(user);
    };

    if (isLoading) {
        return (
            <Card className="neu-card">
                <CardContent className="flex items-center justify-center p-8">
                    <Loader2 className="w-8 h-8 animate-spin text-neu-accent" />
                    <span className="ml-2 text-neu-text-primary">Loading users...</span>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle className="text-neu-text-primary">Platform Users ({filteredUsers.length})</CardTitle>
                <div className="relative mt-4">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neu-text-secondary w-4 h-4" />
                    <Input
                        placeholder="Search users by email or name..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 neu-inset border-0"
                    />
                </div>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>User</TableHead>
                            <TableHead>Company</TableHead>
                            <TableHead>Plan</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Joined</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredUsers.map(user => {
                            const company = getUserCompany(user);
                            const subscription = getUserSubscription(user);
                            const hasIssues = hasDataIssues(user);
                            
                            return (
                                <TableRow key={user.id}>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            {hasIssues && <AlertTriangle className="w-4 h-4 text-red-500" />}
                                            <div>
                                                <p className="font-medium">{user.full_name || 'Unnamed User'}</p>
                                                <p className="text-sm text-neu-text-secondary">{user.email}</p>
                                                {!user.company_id && <p className="text-xs text-red-500">Missing company_id</p>}
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        {company ? (
                                            <div>
                                                <p className="font-medium">{company.company_name}</p>
                                                <p className="text-xs text-neu-text-secondary">{company.company_id}</p>
                                            </div>
                                        ) : (
                                            <span className="text-red-500">No Company</span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        {subscription ? (
                                            <Badge className="capitalize">{subscription.plan_name || 'premium'}</Badge>
                                        ) : (
                                            <span className="text-red-500">Missing plan_id</span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        {subscription ? (
                                            <Badge className={
                                                subscription.status === 'active' ? 'bg-green-600 text-white' :
                                                subscription.status === 'trial' ? 'bg-blue-600 text-white' :
                                                'bg-gray-600 text-white'
                                            }>
                                                {subscription.status}
                                            </Badge>
                                        ) : (
                                            <Badge className="bg-red-600 text-white">No Subscription</Badge>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        {format(new Date(user.created_date), 'MMM dd, yyyy')}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex items-center gap-2 justify-end">
                                            {hasIssues && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => handleFixUserData(user)}
                                                    className="neu-button text-xs"
                                                >
                                                    Fix Data
                                                </Button>
                                            )}
                                            <Button
                                                variant="destructive"
                                                size="sm"
                                                onClick={() => handleDeleteUser(user)}
                                                disabled={isDeletingUser === user.id}
                                                className="text-xs"
                                            >
                                                {isDeletingUser === user.id ? (
                                                    <Loader2 className="w-3 h-3 animate-spin" />
                                                ) : (
                                                    <><UserX className="w-3 h-3 mr-1" />Delete</>
                                                )}
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}