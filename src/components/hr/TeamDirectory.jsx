/**
 * ITEM 22: Activate team directory with staff listing by branch
 */
import React, { useState, useEffect } from 'react';
import { Employee } from '@/api/entities';
import { Branch } from '@/api/entities';
import { CompanyProfile } from '@/api/entities';
import { User } from '@/api/entities';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, Users, Building2, User as UserIcon, Mail, Phone } from 'lucide-react';

export default function TeamDirectory() {
    const [employees, setEmployees] = useState([]);
    const [branches, setBranches] = useState([]);
    const [filteredEmployees, setFilteredEmployees] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedBranch, setSelectedBranch] = useState('all');
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        loadTeamData();
    }, []);

    useEffect(() => {
        filterEmployees();
    }, [employees, searchTerm, selectedBranch]);

    const loadTeamData = async () => {
        setIsLoading(true);
        try {
            const user = await User.me();
            const profiles = await CompanyProfile.filter({ created_by: user.email });
            
            if (profiles.length > 0) {
                const profile = profiles[0];
                
                // Load employees for this company
                const companyEmployees = await Employee.filter({ company_id: profile.id });
                setEmployees(companyEmployees);
                
                // Load branches
                const companyBranches = await Branch.filter({ company_id: profile.id });
                setBranches(companyBranches);
            }
        } catch (error) {
            console.error('Error loading team data:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const filterEmployees = () => {
        let filtered = employees.filter(emp => emp.is_active); // Only active employees
        
        if (searchTerm) {
            filtered = filtered.filter(emp => 
                emp.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                emp.position?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                emp.department?.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }
        
        if (selectedBranch && selectedBranch !== 'all') {
            filtered = filtered.filter(emp => emp.branch_id === selectedBranch);
        }
        
        setFilteredEmployees(filtered);
    };

    const groupEmployeesByBranch = () => {
        const grouped = {};
        
        filteredEmployees.forEach(employee => {
            const branchId = employee.branch_id || 'unassigned';
            const branchName = branchId === 'unassigned' 
                ? 'Unassigned' 
                : branches.find(b => b.id === branchId)?.branch_name || 'Unknown Branch';
            
            if (!grouped[branchName]) {
                grouped[branchName] = [];
            }
            grouped[branchName].push(employee);
        });
        
        return grouped;
    };

    const getEmployeeSupervisor = (employee) => {
        if (!employee.supervisor_id) return 'Not assigned';
        const supervisor = employees.find(emp => emp.id === employee.supervisor_id);
        return supervisor ? supervisor.full_name : 'Not found';
    };

    if (isLoading) {
        return <div className="p-4">Loading team directory...</div>;
    }

    const groupedEmployees = groupEmployeesByBranch();

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-neu-text-primary flex items-center gap-2">
                        <Users className="w-6 h-6" />
                        Team Directory
                    </h2>
                    <p className="text-neu-text-secondary">
                        {filteredEmployees.length} active team members
                    </p>
                </div>
            </div>

            {/* Filters */}
            <Card className="neu-card">
                <CardContent className="p-4">
                    <div className="flex flex-col md:flex-row gap-4">
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neu-text-secondary w-4 h-4" />
                            <Input
                                placeholder="Search by name, position, or department..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10 neu-inset border-none"
                            />
                        </div>
                        <div className="w-48">
                            <Select value={selectedBranch} onValueChange={setSelectedBranch}>
                                <SelectTrigger className="neu-button border-none">
                                    <SelectValue placeholder="Filter by branch" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Branches</SelectItem>
                                    {branches.map(branch => (
                                        <SelectItem key={branch.id} value={branch.id}>
                                            {branch.branch_name}
                                        </SelectItem>
                                    ))}
                                    <SelectItem value="unassigned">Unassigned</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Team Members by Branch */}
            {Object.entries(groupedEmployees).map(([branchName, branchEmployees]) => (
                <Card key={branchName} className="neu-card">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Building2 className="w-5 h-5" />
                            {branchName}
                            <Badge variant="secondary" className="neu-button">
                                {branchEmployees.length} members
                            </Badge>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {branchEmployees.map(employee => (
                                <div key={employee.id} className="p-4 neu-inset rounded-xl">
                                    <div className="flex items-start gap-3">
                                        <div className="w-12 h-12 neu-button rounded-xl flex items-center justify-center">
                                            <UserIcon className="w-6 h-6 text-neu-accent" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h4 className="font-semibold text-neu-text-primary truncate">
                                                {employee.full_name}
                                            </h4>
                                            <p className="text-sm text-neu-text-secondary truncate">
                                                {employee.position}
                                            </p>
                                            {employee.department && (
                                                <Badge variant="outline" className="text-xs mt-1">
                                                    {employee.department}
                                                </Badge>
                                            )}
                                            
                                            <div className="mt-3 space-y-1">
                                                {employee.email && (
                                                    <div className="flex items-center gap-2 text-xs text-neu-text-secondary">
                                                        <Mail className="w-3 h-3" />
                                                        <span className="truncate">{employee.email}</span>
                                                    </div>
                                                )}
                                                {employee.phone && (
                                                    <div className="flex items-center gap-2 text-xs text-neu-text-secondary">
                                                        <Phone className="w-3 h-3" />
                                                        <span>{employee.phone}</span>
                                                    </div>
                                                )}
                                                <div className="text-xs text-neu-text-secondary">
                                                    <strong>Reports to:</strong> {getEmployeeSupervisor(employee)}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            ))}

            {filteredEmployees.length === 0 && (
                <Card className="neu-card">
                    <CardContent className="p-8 text-center">
                        <Users className="w-16 h-16 mx-auto mb-4 text-neu-text-secondary opacity-50" />
                        <h3 className="text-lg font-semibold text-neu-text-primary mb-2">No Team Members Found</h3>
                        <p className="text-neu-text-secondary">
                            {searchTerm || selectedBranch !== 'all' 
                                ? "No employees match your current filters."
                                : "Add employees to see your team directory."
                            }
                        </p>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}