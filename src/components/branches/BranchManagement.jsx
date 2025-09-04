import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { Plus, Edit, Trash2, Building2, MapPin, Phone, Mail, User as UserIcon, Calendar } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { format } from 'date-fns';

// CRITICAL FIX: Import entities correctly
import { Branch } from '@/api/entities';
import { User } from '@/api/entities';
import { CompanyProfile } from '@/api/entities';

export default function BranchManagement() {
    const [branches, setBranches] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingBranch, setEditingBranch] = useState(null);
    const [user, setUser] = useState(null);
    const [companyProfile, setCompanyProfile] = useState(null);
    const { toast } = useToast();

    useEffect(() => {
        loadBranches();
    }, []);

    const loadBranches = async () => {
        setIsLoading(true);
        try {
            // CRITICAL FIX: Add proper error handling and null checks
            if (!User || typeof User.me !== 'function') {
                throw new Error('User service not available');
            }

            const currentUser = await User.me();
            if (!currentUser) {
                throw new Error('Unable to get current user');
            }
            
            setUser(currentUser);

            if (!currentUser.company_id) {
                console.warn('User has no company_id, cannot load branches');
                setBranches([]);
                return;
            }

            // Load company profile
            if (CompanyProfile && typeof CompanyProfile.filter === 'function') {
                const profiles = await CompanyProfile.filter({ created_by: currentUser.email });
                if (profiles.length > 0) {
                    setCompanyProfile(profiles[0]);
                }
            }

            // Load branches for this company
            if (Branch && typeof Branch.filter === 'function') {
                const companyBranches = await Branch.filter({ company_id: currentUser.company_id });
                setBranches(Array.isArray(companyBranches) ? companyBranches : []);
            } else {
                throw new Error('Branch service not available');
            }

        } catch (error) {
            console.error('Error loading branches:', error);
            toast({
                title: 'Error Loading Branches',
                description: error.message || 'Could not load branch information.',
                variant: 'destructive',
            });
            setBranches([]); // Set empty array as fallback
        } finally {
            setIsLoading(false);
        }
    };

    const handleCreateBranch = () => {
        setEditingBranch(null);
        setShowForm(true);
    };

    const handleEditBranch = (branch) => {
        setEditingBranch(branch);
        setShowForm(true);
    };

    const handleSaveBranch = async (branchData) => {
        try {
            if (!user?.company_id) {
                throw new Error('Company information not available');
            }

            const dataToSave = {
                ...branchData,
                company_id: user.company_id
            };

            if (editingBranch) {
                await Branch.update(editingBranch.id, dataToSave);
                toast({ title: 'Branch Updated', description: 'Branch information has been updated successfully.' });
            } else {
                await Branch.create(dataToSave);
                toast({ title: 'Branch Created', description: 'New branch has been created successfully.' });
            }

            setShowForm(false);
            setEditingBranch(null);
            await loadBranches();
        } catch (error) {
            console.error('Error saving branch:', error);
            toast({
                title: 'Error Saving Branch',
                description: error.message || 'Could not save branch information.',
                variant: 'destructive',
            });
        }
    };

    const handleDeleteBranch = async (branch) => {
        if (!window.confirm(`Are you sure you want to delete branch "${branch.branch_name}"? This action cannot be undone.`)) {
            return;
        }

        try {
            await Branch.delete(branch.id);
            toast({ title: 'Branch Deleted', description: 'Branch has been deleted successfully.' });
            await loadBranches();
        } catch (error) {
            console.error('Error deleting branch:', error);
            toast({
                title: 'Error Deleting Branch',
                description: error.message || 'Could not delete branch.',
                variant: 'destructive',
            });
        }
    };

    if (isLoading) {
        return (
            <div className="space-y-4">
                <div className="h-8 bg-gray-200 rounded animate-pulse" />
                <div className="h-64 bg-gray-200 rounded animate-pulse" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <Card className="neu-card">
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div className="flex items-center gap-3">
                            <Building2 className="w-6 h-6 text-neu-accent" />
                            <div>
                                <CardTitle className="text-xl font-bold text-neu-text-primary">
                                    Branch Management
                                </CardTitle>
                                <p className="text-sm text-neu-text-secondary">
                                    Manage your business locations and branches
                                </p>
                            </div>
                        </div>
                        <Button onClick={handleCreateBranch} className="neu-button-interactive">
                            <Plus className="w-4 h-4 mr-2" />
                            Add Branch
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {branches.length === 0 ? (
                        <div className="text-center py-12">
                            <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                            <h3 className="text-lg font-medium text-gray-900 mb-2">No Branches Yet</h3>
                            <p className="text-gray-600 mb-4">Create your first branch to organize your business locations.</p>
                            <Button onClick={handleCreateBranch} className="neu-button-interactive">
                                <Plus className="w-4 h-4 mr-2" />
                                Create First Branch
                            </Button>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Branch Name</TableHead>
                                        <TableHead>Branch Code</TableHead>
                                        <TableHead>Address</TableHead>
                                        <TableHead>Manager</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {branches.map((branch) => (
                                        <TableRow key={branch.id}>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <Building2 className="w-4 h-4 text-neu-accent" />
                                                    <span className="font-medium">{branch.branch_name}</span>
                                                    {branch.is_head_office && (
                                                        <Badge className="text-xs neu-button border-0">Head Office</Badge>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <code className="bg-gray-100 px-2 py-1 rounded text-sm">
                                                    {branch.branch_code}
                                                </code>
                                            </TableCell>
                                            <TableCell>
                                                {branch.address ? (
                                                    <div className="flex items-start gap-1">
                                                        <MapPin className="w-4 h-4 text-gray-400 mt-0.5" />
                                                        <span className="text-sm">{branch.address}</span>
                                                    </div>
                                                ) : (
                                                    <span className="text-gray-400 text-sm">Not specified</span>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                {branch.manager_name ? (
                                                    <div className="flex items-center gap-1">
                                                        <UserIcon className="w-4 h-4 text-gray-400" />
                                                        <span className="text-sm">{branch.manager_name}</span>
                                                    </div>
                                                ) : (
                                                    <span className="text-gray-400 text-sm">Not assigned</span>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <Badge 
                                                    className={`${
                                                        branch.is_active 
                                                            ? 'bg-green-100 text-green-800' 
                                                            : 'bg-red-100 text-red-800'
                                                    }`}
                                                >
                                                    {branch.is_active ? 'Active' : 'Inactive'}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex gap-2">
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() => handleEditBranch(branch)}
                                                        className="neu-button"
                                                    >
                                                        <Edit className="w-4 h-4" />
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() => handleDeleteBranch(branch)}
                                                        className="text-red-600 hover:text-red-700"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>

            <BranchForm
                branch={editingBranch}
                open={showForm}
                onSave={handleSaveBranch}
                onCancel={() => {
                    setShowForm(false);
                    setEditingBranch(null);
                }}
            />
        </div>
    );
}

// BranchForm Component
function BranchForm({ branch, open, onSave, onCancel }) {
    const [formData, setFormData] = useState({
        branch_name: '',
        branch_code: '',
        address: '',
        phone: '',
        email: '',
        manager_name: '',
        manager_email: '',
        is_head_office: false,
        is_active: true,
        opening_date: new Date().toISOString().split('T')[0],
        currency: 'KES',
        timezone: 'Africa/Nairobi',
        business_hours: 'Mon-Fri: 8AM-6PM'
    });

    useEffect(() => {
        if (branch) {
            setFormData({
                branch_name: branch.branch_name || '',
                branch_code: branch.branch_code || '',
                address: branch.address || '',
                phone: branch.phone || '',
                email: branch.email || '',
                manager_name: branch.manager_name || '',
                manager_email: branch.manager_email || '',
                is_head_office: branch.is_head_office || false,
                is_active: branch.is_active !== undefined ? branch.is_active : true,
                opening_date: branch.opening_date || new Date().toISOString().split('T')[0],
                currency: branch.currency || 'KES',
                timezone: branch.timezone || 'Africa/Nairobi',
                business_hours: branch.business_hours || 'Mon-Fri: 8AM-6PM'
            });
        } else {
            // Reset form for new branch
            setFormData({
                branch_name: '',
                branch_code: '',
                address: '',
                phone: '',
                email: '',
                manager_name: '',
                manager_email: '',
                is_head_office: false,
                is_active: true,
                opening_date: new Date().toISOString().split('T')[0],
                currency: 'KES',
                timezone: 'Africa/Nairobi',
                business_hours: 'Mon-Fri: 8AM-6PM'
            });
        }
    }, [branch, open]);

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave(formData);
    };

    return (
        <Dialog open={open} onOpenChange={onCancel}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {branch ? 'Edit Branch' : 'Create New Branch'}
                    </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="branch_name">Branch Name *</Label>
                            <Input
                                id="branch_name"
                                value={formData.branch_name}
                                onChange={(e) => setFormData({...formData, branch_name: e.target.value})}
                                placeholder="e.g., Nairobi Main Branch"
                                required
                            />
                        </div>
                        <div>
                            <Label htmlFor="branch_code">Branch Code *</Label>
                            <Input
                                id="branch_code"
                                value={formData.branch_code}
                                onChange={(e) => setFormData({...formData, branch_code: e.target.value})}
                                placeholder="e.g., NRB01"
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <Label htmlFor="address">Address</Label>
                        <Input
                            id="address"
                            value={formData.address}
                            onChange={(e) => setFormData({...formData, address: e.target.value})}
                            placeholder="Physical address of the branch"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="phone">Phone Number</Label>
                            <Input
                                id="phone"
                                value={formData.phone}
                                onChange={(e) => setFormData({...formData, phone: e.target.value})}
                                placeholder="+254 700 000 000"
                            />
                        </div>
                        <div>
                            <Label htmlFor="email">Email Address</Label>
                            <Input
                                id="email"
                                type="email"
                                value={formData.email}
                                onChange={(e) => setFormData({...formData, email: e.target.value})}
                                placeholder="branch@company.com"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="manager_name">Manager Name</Label>
                            <Input
                                id="manager_name"
                                value={formData.manager_name}
                                onChange={(e) => setFormData({...formData, manager_name: e.target.value})}
                                placeholder="Branch manager's name"
                            />
                        </div>
                        <div>
                            <Label htmlFor="manager_email">Manager Email</Label>
                            <Input
                                id="manager_email"
                                type="email"
                                value={formData.manager_email}
                                onChange={(e) => setFormData({...formData, manager_email: e.target.value})}
                                placeholder="manager@company.com"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="opening_date">Opening Date</Label>
                            <Input
                                id="opening_date"
                                type="date"
                                value={formData.opening_date}
                                onChange={(e) => setFormData({...formData, opening_date: e.target.value})}
                            />
                        </div>
                        <div>
                            <Label htmlFor="business_hours">Business Hours</Label>
                            <Input
                                id="business_hours"
                                value={formData.business_hours}
                                onChange={(e) => setFormData({...formData, business_hours: e.target.value})}
                                placeholder="Mon-Fri: 8AM-6PM"
                            />
                        </div>
                    </div>

                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                            <Switch
                                id="is_head_office"
                                checked={formData.is_head_office}
                                onCheckedChange={(checked) => setFormData({...formData, is_head_office: checked})}
                            />
                            <Label htmlFor="is_head_office">Head Office</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <Switch
                                id="is_active"
                                checked={formData.is_active}
                                onCheckedChange={(checked) => setFormData({...formData, is_active: checked})}
                            />
                            <Label htmlFor="is_active">Active</Label>
                        </div>
                    </div>

                    <div className="flex justify-end gap-3">
                        <Button type="button" variant="outline" onClick={onCancel}>
                            Cancel
                        </Button>
                        <Button type="submit" className="neu-button-interactive">
                            {branch ? 'Update Branch' : 'Create Branch'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}