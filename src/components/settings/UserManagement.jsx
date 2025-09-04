
import React, { useState, useEffect, useCallback } from 'react';
import { User } from '@/api/entities';
import { UserInvitation } from '@/api/entities'; // New import for UserInvitation
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog'; // Added DialogFooter, DialogClose
import { useToast } from '@/components/ui/use-toast';
import { Badge } from '@/components/ui/badge';
import { PlusCircle, Send, Loader2, Users, Trash2, Edit } from 'lucide-react'; // Updated icon imports: PlusCircle, Trash2, Edit added, UserPlus removed

// New imports for Card, Label and Table components
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label'; // Label is still used
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'; // Added Table components

export default function UserManagement() {
    const [users, setUsers] = useState([]);
    const [invitations, setInvitations] = useState([]); // New state for invitations
    const [isLoading, setIsLoading] = useState(true);
    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false); // Renamed from showInviteModal
    const [currentUser, setCurrentUser] = useState(null); // State to store the current authenticated user
    const { toast } = useToast();

    const roles = ["Director", "Accountant", "Manager", "Auditor", "Account Manager", "Employee"];

    // Invite form state managed in parent
    const [inviteForm, setInviteForm] = useState({
        email: '',
        first_name: '',
        last_name: '',
        app_role: 'Employee' // Default role
    });

    // Define role options with descriptions
    const roleOptions = [
        { value: 'Director', label: 'Director', description: 'Full access to all features' },
        { value: 'Accountant', label: 'Accountant', description: 'Access to financial features' },
        { value: 'Manager', label: 'Manager', description: 'Access to operational features' },
        { value: 'Account Manager', label: 'Account Manager', description: 'Write access to invoicing only' },
        { value: 'Auditor', label: 'Auditor', description: 'Read-only access for auditing' },
        { value: 'Employee', label: 'Employee', description: 'Limited access to relevant features' }
    ];

    // Renamed from loadUsers to fetchData
    const fetchData = useCallback(async () => {
        setIsLoading(true);
        try {
            const me = await User.me();
            setCurrentUser(me);

            // CRITICAL FIX (#8): Fetch all users for the company
            if (me.company_id) {
                const companyUsers = await User.filter({ company_id: me.company_id });
                // Filter out pending invitations from the user list if they exist there by mistake
                const filteredUsers = companyUsers.filter(u => u.status !== 'pending_invitation');
                setUsers(filteredUsers);

                const pendingInvitations = await UserInvitation.filter({ company_id: me.company_id, status: 'pending' });
                setInvitations(pendingInvitations);
            }
        } catch (error) {
            console.error("Error fetching user data:", error);
            toast({ title: "Error", description: "Could not fetch user data.", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleRoleChange = async (userId, newRole) => {
        try {
            await User.update(userId, { app_role: newRole });
            toast({ title: "Success", description: "User role updated successfully." });
            fetchData(); // Reload users to reflect changes
        } catch (error) {
            console.error('Error updating user role:', error);
            toast({ title: "Error", description: "Failed to update user role.", variant: "destructive" });
        }
    };

    const handleInviteUser = async (inviteData) => {
        try {
            const user = await User.me(); // Get current user info for company_id and invited_by

            await UserInvitation.create({
                ...inviteData,
                company_id: user.company_id,
                company_name: user?.company_name || 'Your Company', // Use current user's company name
                invited_by: user.email,
                expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 days expiration
            });

            toast({ title: "Success", description: "User invitation sent successfully." });
            setIsInviteModalOpen(false); // Close modal after sending
            setInviteForm({ email: '', first_name: '', last_name: '', app_role: 'Employee' }); // Reset form
            fetchData(); // Reload users/invitations to show new invitation
        } catch (error) {
            console.error('Error inviting user:', error);
            toast({ title: "Error", description: "Failed to send invitation.", variant: "destructive" });
            throw error; // Re-throw to allow `isSending` to be reset in modal
        }
    };

    const handleRevokeInvitation = async (invitationId) => {
        try {
            await UserInvitation.delete(invitationId);
            toast({ title: "Success", description: "Invitation revoked successfully." });
            fetchData(); // Reload invitations
        } catch (error) {
            console.error('Error revoking invitation:', error);
            toast({ title: "Error", description: "Failed to revoke invitation.", variant: "destructive" });
        }
    };

    return (
        <div className="space-y-6">
            <Card className="neu-card">
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle className="text-xl font-bold text-neu-text-primary">Users & Permissions</CardTitle>
                            <CardDescription className="text-neu-text-secondary">Manage who has access to your company data</CardDescription>
                        </div>
                        <Button onClick={() => setIsInviteModalOpen(true)} className="neu-button-interactive">
                            <PlusCircle className="w-4 h-4 mr-2" /> {/* Changed from UserPlus to PlusCircle */}
                            Invite User
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="space-y-4">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="neu-inset h-16 animate-pulse rounded-lg"></div>
                            ))}
                        </div>
                    ) : users.length > 0 ? (
                        <Table className="w-full">
                            <TableHeader>
                                <TableRow className="neu-inset-sm">
                                    <TableHead className="text-neu-text-secondary w-[200px]">Name</TableHead>
                                    <TableHead className="text-neu-text-secondary">Email</TableHead>
                                    <TableHead className="text-neu-text-secondary w-[200px]">Role</TableHead>
                                    <TableHead className="text-neu-text-secondary w-[100px] text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {users.map((user) => (
                                    <TableRow key={user.id} className="neu-inset-sm items-center hover:bg-neu-inset-hover">
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 neu-button rounded-full flex items-center justify-center">
                                                    <span className="text-neu-text-primary font-semibold text-sm">
                                                        {user.full_name?.charAt(0) || user.email?.charAt(0)?.toUpperCase() || 'U'}
                                                    </span>
                                                </div>
                                                <p className="font-medium text-neu-text-primary">{user.full_name || 'N/A'}</p>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-neu-text-secondary">{user.email}</TableCell>
                                        <TableCell>
                                            <Select
                                                value={user.app_role || 'Employee'} // Default to 'Employee' if no role is set
                                                onValueChange={(newRole) => handleRoleChange(user.id, newRole)}
                                                disabled={user.id === currentUser?.id} // Can't change own role
                                            >
                                                <SelectTrigger className="w-40 neu-button border-none">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent className="neu-card border-none">
                                                    {roleOptions.map(role => (
                                                        <SelectItem key={role.value} value={role.value}>
                                                            <div>
                                                                <p className="font-medium">{role.label}</p>
                                                                <p className="text-xs text-neu-text-secondary">{role.description}</p>
                                                            </div>
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {user.id === currentUser?.id && (
                                                <Badge className="neu-button border-0 text-neu-accent">You</Badge>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    ) : (
                        <div className="text-center py-8 neu-inset rounded-lg">
                            <Users className="mx-auto h-12 w-12 text-neu-text-secondary mb-4" />
                            <h3 className="text-lg font-medium text-neu-text-primary mb-2">No users found</h3>
                            <p className="text-neu-text-secondary mb-4">Invite team members to collaborate on your business.</p>
                            <Button onClick={() => setIsInviteModalOpen(true)} className="neu-button-interactive">
                                <PlusCircle className="w-4 h-4 mr-2" /> {/* Changed from UserPlus to PlusCircle */}
                                Invite First User
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Pending Invitations Section */}
            {invitations.length > 0 && (
                <Card className="neu-card">
                    <CardHeader>
                        <CardTitle className="text-xl font-bold text-neu-text-primary">Pending Invitations</CardTitle>
                        <CardDescription className="text-neu-text-secondary">Invitations that have been sent but not yet accepted.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table className="w-full">
                            <TableHeader>
                                <TableRow className="neu-inset-sm">
                                    <TableHead className="text-neu-text-secondary">Email</TableHead>
                                    <TableHead className="text-neu-text-secondary">Role</TableHead>
                                    <TableHead className="text-neu-text-secondary">Expires</TableHead>
                                    <TableHead className="text-neu-text-secondary text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {invitations.map((invitation) => (
                                    <TableRow key={invitation.id} className="neu-inset-sm items-center hover:bg-neu-inset-hover">
                                        <TableCell className="font-medium text-neu-text-primary">{invitation.email}</TableCell>
                                        <TableCell className="text-neu-text-secondary">{invitation.app_role}</TableCell>
                                        <TableCell className="text-neu-text-secondary">
                                            {new Date(invitation.expires_at).toLocaleDateString()}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleRevokeInvitation(invitation.id)}
                                                className="text-red-500 hover:text-red-600 p-2"
                                                title="Revoke Invitation"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            )}

            {/* Invite User Modal */}
            <InviteUserModal
                open={isInviteModalOpen}
                onOpenChange={setIsInviteModalOpen}
                onInvite={handleInviteUser}
                roleOptions={roleOptions}
                inviteForm={inviteForm} // Pass parent state
                setInviteForm={setInviteForm} // Pass setter for parent state
            />
        </div>
    );
}

// Invite User Modal Component
const InviteUserModal = ({ open, onOpenChange, onInvite, roleOptions, inviteForm, setInviteForm }) => {
    const [isSending, setIsSending] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSending(true);
        try {
            await onInvite(inviteForm);
            // Form is reset in parent handleInviteUser, and modal is closed there too
        } catch (error) {
            // Error handled by toast in parent; just prevent sending state from clearing
        } finally {
            setIsSending(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="neu-card border-none">
                <DialogHeader>
                    <DialogTitle>Invite New User</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="first_name">First Name</Label>
                            <Input
                                id="first_name"
                                value={inviteForm.first_name}
                                onChange={(e) => setInviteForm({ ...inviteForm, first_name: e.target.value })}
                                className="neu-inset border-none"
                                required
                            />
                        </div>
                        <div>
                            <Label htmlFor="last_name">Last Name</Label>
                            <Input
                                id="last_name"
                                value={inviteForm.last_name}
                                onChange={(e) => setInviteForm({ ...inviteForm, last_name: e.target.value })}
                                className="neu-inset border-none"
                                required
                            />
                        </div>
                    </div>
                    <div>
                        <Label htmlFor="email">Email Address</Label>
                        <Input
                            id="email"
                            type="email"
                            value={inviteForm.email}
                            onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                            className="neu-inset border-none"
                            required
                        />
                    </div>
                    <div>
                        <Label htmlFor="role">Role</Label>
                        <Select value={inviteForm.app_role} onValueChange={(value) => setInviteForm({ ...inviteForm, app_role: value })}>
                            <SelectTrigger className="neu-inset border-none">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="neu-card border-none">
                                {roleOptions.map(role => (
                                    <SelectItem key={role.value} value={role.value}>
                                        <div>
                                            <p className="font-medium">{role.label}</p>
                                            <p className="text-xs text-neu-text-secondary">{role.description}</p>
                                        </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <DialogFooter className="pt-4">
                        <DialogClose asChild>
                            <Button type="button" variant="outline" className="neu-button" disabled={isSending}>
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button type="submit" className="neu-button-interactive" disabled={isSending}>
                            {isSending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
                            {isSending ? 'Sending...' : 'Send Invitation'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};
