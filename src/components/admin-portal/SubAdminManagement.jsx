import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Users, UserPlus, Shield, Trash2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { SubAdmin } from '@/api/entities';
import { AdminAuditLog } from '@/api/entities';
import { User } from '@/api/entities';

export default function SubAdminManagement() {
    const [subAdmins, setSubAdmins] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [newSubAdmin, setNewSubAdmin] = useState({
        sub_admin_email: '',
        sub_admin_name: '',
        permissions: []
    });
    const { toast } = useToast();

    const availablePermissions = [
        { key: 'ewallet_reviews', label: 'eWallet Reviews', description: 'Review and approve eWallet activation requests' },
        { key: 'consultation_reviews', label: 'Consultation Reviews', description: 'Handle consultation requests' },
        { key: 'user_management', label: 'User Management', description: 'Manage user accounts and subscriptions' },
        { key: 'payment_reviews', label: 'Payment Reviews', description: 'Review payment issues and disputes' },
        { key: 'partner_management', label: 'Partner Management', description: 'Manage accounting partners' }
    ];

    useEffect(() => {
        loadSubAdmins();
    }, []);

    const loadSubAdmins = async () => {
        setIsLoading(true);
        try {
            const user = await User.me();
            const adminSubAdmins = await SubAdmin.filter({ admin_email: user.email });
            setSubAdmins(adminSubAdmins);
        } catch (error) {
            console.error('Failed to load sub-admins:', error);
            toast({
                title: 'Error',
                description: 'Failed to load sub-admin list.',
                variant: 'destructive'
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleAddSubAdmin = async () => {
        try {
            const user = await User.me();
            
            await SubAdmin.create({
                admin_email: user.email,
                sub_admin_email: newSubAdmin.sub_admin_email,
                sub_admin_name: newSubAdmin.sub_admin_name,
                permissions: newSubAdmin.permissions
            });

            // Log the action
            await AdminAuditLog.create({
                admin_email: user.email,
                admin_name: user.full_name,
                admin_type: 'admin',
                action: 'created_sub_admin',
                target_entity: 'sub_admin',
                target_id: newSubAdmin.sub_admin_email,
                details: {
                    sub_admin_name: newSubAdmin.sub_admin_name,
                    permissions: newSubAdmin.permissions
                }
            });

            toast({
                title: 'Sub-Admin Added',
                description: `${newSubAdmin.sub_admin_name} has been added as a sub-admin.`
            });

            setNewSubAdmin({ sub_admin_email: '', sub_admin_name: '', permissions: [] });
            setIsDialogOpen(false);
            loadSubAdmins();
        } catch (error) {
            console.error('Failed to add sub-admin:', error);
            toast({
                title: 'Error',
                description: 'Failed to add sub-admin. Please try again.',
                variant: 'destructive'
            });
        }
    };

    const handleRemoveSubAdmin = async (subAdminId, subAdminName) => {
        try {
            const user = await User.me();
            
            await SubAdmin.delete(subAdminId);

            // Log the action
            await AdminAuditLog.create({
                admin_email: user.email,
                admin_name: user.full_name,
                admin_type: 'admin',
                action: 'removed_sub_admin',
                target_entity: 'sub_admin',
                target_id: subAdminId,
                details: { sub_admin_name: subAdminName }
            });

            toast({
                title: 'Sub-Admin Removed',
                description: `${subAdminName} has been removed from sub-admin role.`
            });

            loadSubAdmins();
        } catch (error) {
            console.error('Failed to remove sub-admin:', error);
            toast({
                title: 'Error',
                description: 'Failed to remove sub-admin. Please try again.',
                variant: 'destructive'
            });
        }
    };

    const handlePermissionChange = (permission, checked) => {
        setNewSubAdmin(prev => ({
            ...prev,
            permissions: checked 
                ? [...prev.permissions, permission]
                : prev.permissions.filter(p => p !== permission)
        }));
    };

    return (
        <Card className="neu-card">
            <CardHeader>
                <div className="flex justify-between items-center">
                    <CardTitle className="flex items-center gap-2">
                        <Users className="w-6 h-6 text-neu-accent" />
                        Sub-Admin Management
                    </CardTitle>
                    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                        <DialogTrigger asChild>
                            <Button className="neu-button-interactive gap-2">
                                <UserPlus className="w-4 h-4" />
                                Add Sub-Admin
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl">
                            <DialogHeader>
                                <DialogTitle>Add New Sub-Admin</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
                                <div>
                                    <Label htmlFor="email">Email Address</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        placeholder="subadmin@example.com"
                                        value={newSubAdmin.sub_admin_email}
                                        onChange={(e) => setNewSubAdmin(prev => ({ ...prev, sub_admin_email: e.target.value }))}
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="name">Full Name</Label>
                                    <Input
                                        id="name"
                                        placeholder="John Doe"
                                        value={newSubAdmin.sub_admin_name}
                                        onChange={(e) => setNewSubAdmin(prev => ({ ...prev, sub_admin_name: e.target.value }))}
                                    />
                                </div>
                                <div>
                                    <Label>Permissions</Label>
                                    <div className="space-y-3 mt-2">
                                        {availablePermissions.map(permission => (
                                            <div key={permission.key} className="flex items-start space-x-3">
                                                <Checkbox
                                                    id={permission.key}
                                                    checked={newSubAdmin.permissions.includes(permission.key)}
                                                    onCheckedChange={(checked) => handlePermissionChange(permission.key, checked)}
                                                />
                                                <div className="space-y-1">
                                                    <Label htmlFor={permission.key} className="text-sm font-medium">
                                                        {permission.label}
                                                    </Label>
                                                    <p className="text-xs text-neu-text-secondary">
                                                        {permission.description}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <div className="flex justify-end gap-2">
                                    <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                                        Cancel
                                    </Button>
                                    <Button onClick={handleAddSubAdmin} disabled={!newSubAdmin.sub_admin_email || !newSubAdmin.sub_admin_name}>
                                        Add Sub-Admin
                                    </Button>
                                </div>
                            </div>
                        </DialogContent>
                    </Dialog>
                </div>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <div className="flex justify-center p-8">
                        <div className="animate-spin w-6 h-6 border-2 border-neu-accent border-t-transparent rounded-full" />
                    </div>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Email</TableHead>
                                <TableHead>Permissions</TableHead>
                                <TableHead>Workload</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {subAdmins.map((subAdmin) => (
                                <TableRow key={subAdmin.id}>
                                    <TableCell className="font-medium">{subAdmin.sub_admin_name}</TableCell>
                                    <TableCell>{subAdmin.sub_admin_email}</TableCell>
                                    <TableCell>
                                        <div className="flex flex-wrap gap-1">
                                            {subAdmin.permissions.map(permission => (
                                                <Badge key={permission} variant="secondary" className="text-xs">
                                                    {availablePermissions.find(p => p.key === permission)?.label}
                                                </Badge>
                                            ))}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant={subAdmin.assigned_workload > 10 ? 'destructive' : 'default'}>
                                            {subAdmin.assigned_workload} tasks
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant={subAdmin.status === 'active' ? 'default' : 'secondary'}>
                                            {subAdmin.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => handleRemoveSubAdmin(subAdmin.id, subAdmin.sub_admin_name)}
                                            className="text-red-600 hover:text-red-700"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    );
}