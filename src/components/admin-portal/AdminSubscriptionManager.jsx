import React, { useState, useEffect, useCallback } from 'react';
import { Subscription } from '@/api/entities';
import { User } from '@/api/entities';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { Search, Edit, Eye, ShieldCheck, Calendar, XCircle, CheckCircle, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

export default function AdminSubscriptionManager() {
    const [subscriptions, setSubscriptions] = useState([]);
    const [users, setUsers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const { toast } = useToast();

    const loadData = useCallback(async () => {
        setIsLoading(true);
        try {
            const [allSubscriptions, allUsers] = await Promise.all([
                Subscription.list(),
                User.list()
            ]);
            setSubscriptions(allSubscriptions || []);
            setUsers(allUsers || []);
        } catch (error) {
            console.error('Error loading subscription data:', error);
            toast({
                title: 'Error',
                description: 'Failed to load subscription data.',
                variant: 'destructive'
            });
        }
        setIsLoading(false);
    }, [toast]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const filteredSubscriptions = (subscriptions || []).filter(sub =>
        sub.user_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sub.company_name?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleUpdateStatus = async (subscription, newStatus) => {
        try {
            // CRITICAL FIX: Ensure all required fields are preserved during update
            const updateData = {
                // Preserve existing required fields
                company_id: subscription.company_id,
                user_email: subscription.user_email,
                plan_id: subscription.plan_id || 'unknown', // Fallback if missing
                
                // Preserve existing optional fields that might be needed
                plan_name: subscription.plan_name,
                start_date: subscription.start_date,
                trial_end_date: subscription.trial_end_date,
                next_billing_date: subscription.next_billing_date,
                billing_cycle: subscription.billing_cycle || 'monthly',
                
                // Update the status
                status: newStatus
            };

            await Subscription.update(subscription.id, updateData);
            toast({ 
                title: 'Success', 
                description: `Subscription status updated to ${newStatus}.` 
            });
            loadData(); // Refresh data
        } catch (error) {
            console.error('Error updating subscription status:', error);
            toast({ 
                title: 'Error', 
                description: `Could not update status: ${error.message}`, 
                variant: 'destructive' 
            });
        }
    };

    const statusColors = {
        active: 'bg-green-600 text-white',
        trial: 'bg-blue-600 text-white',
        inactive: 'bg-gray-600 text-gray-200',
        past_due: 'bg-yellow-600 text-black',
        cancelled: 'bg-red-600 text-white'
    };

    if (isLoading) {
        return (
            <Card className="neu-card">
                <CardContent className="flex items-center justify-center p-8">
                    <Loader2 className="w-8 h-8 animate-spin text-neu-accent" />
                    <span className="ml-2 text-neu-text-primary">Loading subscription data...</span>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle className="text-neu-text-primary">All User Subscriptions ({filteredSubscriptions.length})</CardTitle>
                <div className="relative mt-4">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neu-text-secondary w-4 h-4" />
                    <Input
                        placeholder="Search by user email or company..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 neu-inset border-0 text-neu-text-primary placeholder:text-neu-text-secondary"
                    />
                </div>
            </CardHeader>
            <CardContent>
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow className="border-neu-text-secondary/20 hover:bg-transparent">
                                <TableHead className="text-neu-text-secondary">User / Company</TableHead>
                                <TableHead className="text-neu-text-secondary">Plan</TableHead>
                                <TableHead className="text-neu-text-secondary">Status</TableHead>
                                <TableHead className="text-neu-text-secondary">Billing Period</TableHead>
                                <TableHead className="text-right text-neu-text-secondary">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredSubscriptions.length > 0 ? (
                                filteredSubscriptions.map(sub => (
                                    <TableRow key={sub.id} className="border-neu-text-secondary/20">
                                        <TableCell>
                                            <div>
                                                <p className="font-medium text-neu-text-primary">{sub.company_name || 'N/A'}</p>
                                                <p className="text-sm text-neu-text-secondary">{sub.user_email}</p>
                                                {!sub.company_id && (
                                                    <p className="text-xs text-red-500">Missing company_id</p>
                                                )}
                                                {!sub.plan_id && (
                                                    <p className="text-xs text-orange-500">Missing plan_id</p>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-neu-text-primary">
                                            {sub.plan_name || 'Unknown Plan'}
                                        </TableCell>
                                        <TableCell>
                                            <Badge className={statusColors[sub.status] || 'neu-button text-neu-text-secondary'}>
                                                {sub.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-sm text-neu-text-secondary">
                                            {sub.next_billing_date ? `Renews on ${format(new Date(sub.next_billing_date), 'MMM dd, yyyy')}` : 'N/A'}
                                        </TableCell>
                                        <TableCell className="text-right space-x-1">
                                            {/* Only show actions if required fields exist */}
                                            {sub.company_id && sub.plan_id ? (
                                                <>
                                                    <Button 
                                                        variant="ghost" 
                                                        size="icon" 
                                                        className="text-green-400 hover:text-green-300 neu-button" 
                                                        onClick={() => handleUpdateStatus(sub, 'active')} 
                                                        title="Activate"
                                                        disabled={sub.status === 'active'}
                                                    >
                                                        <CheckCircle className="w-4 h-4"/>
                                                    </Button>
                                                    <Button 
                                                        variant="ghost" 
                                                        size="icon" 
                                                        className="text-red-400 hover:text-red-300 neu-button" 
                                                        onClick={() => handleUpdateStatus(sub, 'cancelled')} 
                                                        title="Cancel"
                                                        disabled={sub.status === 'cancelled'}
                                                    >
                                                        <XCircle className="w-4 h-4"/>
                                                    </Button>
                                                </>
                                            ) : (
                                                <span className="text-xs text-red-500">Cannot update - missing required fields</span>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan="5" className="text-center py-8 text-neu-text-secondary">
                                        No subscriptions found.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    );
}