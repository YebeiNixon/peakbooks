
import React, { useState, useEffect, useCallback } from "react";
import { Employee } from '@/api/entities';
import { User } from '@/api/entities'; // Assuming User entity path
import { CompanyProfile } from '@/api/entities'; // Assuming CompanyProfile entity path
import { Branch } from '@/api/entities'; // Assuming Branch entity path
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { MoreVertical, Edit, Trash2, PowerOff, User as UserIcon, Plus, Building2 } from "lucide-react"; // Renamed User to UserIcon to avoid conflict with User entity
import { useToast } from "@/components/ui/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

import EmployeeForm from './EmployeeForm';
import OffboardEmployeeModal from './OffboardEmployeeModal';

const statusBadgeColors = {
  resigned: "bg-yellow-100 text-yellow-800",
  terminated: "bg-orange-100 text-orange-800",
  dismissed: "bg-red-100 text-red-800",
  deceased: "bg-slate-100 text-slate-800",
  contract_ended: "bg-blue-100 text-blue-800",
  other: "bg-gray-100 text-gray-800",
};

/**
 * ITEM 19 & 20: Show employees per branch and enable moving between branches
 */
export default function EmployeeList() {
  const [employees, setEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [nextEmployeeId, setNextEmployeeId] = useState('001'); // State for the next available employee ID

  const [selectedEmployee, setSelectedEmployee] = useState(null); // Used for edit or offboard
  const [showEmployeeForm, setShowEmployeeForm] = useState(false); // Controls visibility of the EmployeeForm
  const [showOffboardModal, setShowOffboardModal] = useState(false);
  const { toast } = useToast();

  const [branches, setBranches] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState('all');
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [employeeToMove, setEmployeeToMove] = useState(null);
  const [targetBranch, setTargetBranch] = useState('');

  // Combined data loading function for employees and branches
  const loadAllData = useCallback(async () => {
    setIsLoading(true);
    try {
      const user = await User.me();
      if (!user) {
        toast({ title: "Error", description: "User not authenticated.", variant: "destructive" });
        // Optionally handle unauthenticated state, e.g., redirect to login
        return;
      }

      // Fetch Company Profiles associated with the user
      const profiles = await CompanyProfile.filter({ created_by: user.email });
      let companyId = null;
      if (profiles.length > 0) {
        companyId = profiles[0].id;
      } else {
        toast({ title: "Warning", description: "No company profile found for the current user.", variant: "default" });
        setBranches([]);
        setEmployees([]);
        setNextEmployeeId('001'); // Reset if no company profile
        return; // Exit if no company profile found
      }

      // Load Branches for the company
      const branchList = await Branch.filter({ company_id: companyId });
      setBranches(branchList);

      // Load Employees for the company
      const companyEmployees = await Employee.filter({ company_id: companyId });
      setEmployees(companyEmployees);

      // CRITICAL FIX: Calculate next employee ID
      if (companyEmployees.length > 0) {
        const employeeNumbers = companyEmployees
          .map(emp => emp.employee_id)
          .filter(id => id && /^\d+$/.test(id)) // Ensure ID is a string of digits
          .map(id => parseInt(id, 10)) // Parse to integer (base 10)
          .filter(num => !isNaN(num)); // Filter out any non-numeric results
        
        if (employeeNumbers.length > 0) {
          const maxNumber = Math.max(...employeeNumbers);
          setNextEmployeeId(String(maxNumber + 1).padStart(3, '0')); // Format as '001', '002', etc.
        } else {
          setNextEmployeeId('001'); // If all existing employee_ids are invalid or non-numeric
        }
      } else {
        setNextEmployeeId('001'); // If no employees exist, start from '001'
      }

    } catch (error) {
      console.error('Error loading data:', error);
      toast({ title: "Error", description: "Failed to load employees and branches.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]); // Added loadAllData to dependency array

  const filteredEmployees = selectedBranch === 'all'
    ? employees
    : employees.filter(emp => emp.branch_id === selectedBranch);

  const handleMoveEmployee = async () => {
    if (!employeeToMove || !targetBranch) return;

    try {
      await Employee.update(employeeToMove.id, {
        branch_id: targetBranch,
        branch_name: branches.find(b => b.id === targetBranch)?.branch_name || ''
      });

      toast({
        title: "Employee Moved",
        description: `${employeeToMove.full_name} has been moved to the selected branch.`
      });

      setShowMoveModal(false);
      setEmployeeToMove(null);
      setTargetBranch('');
      loadAllData(); // Reload all data after successful move
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to move employee.",
        variant: "destructive"
      });
    }
  };

  const getBranchName = (branchId) => {
    if (!branchId) return 'Unassigned';
    const branch = branches.find(b => b.id === branchId);
    return branch ? branch.branch_name : 'Unknown Branch';
  };

  const handleCreateNew = () => {
    setSelectedEmployee(null); // Clear any previously selected employee
    setShowEmployeeForm(true); // Show the EmployeeForm for adding a new employee
  };

  const handleEdit = (employee) => {
    setSelectedEmployee(employee); // Set the employee to be edited
    setShowEmployeeForm(true); // Show the EmployeeForm
  };

  const handleDelete = async (employee) => {
    if (window.confirm(`Are you sure you want to delete ${employee.full_name}? This action cannot be undone.`)) {
      try {
        await Employee.delete(employee.id);
        toast({
          title: "Employee Deleted",
          description: `${employee.full_name} has been removed from the system.`
        });
        loadAllData(); // Reload all data after deletion
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to delete employee.",
          variant: "destructive"
        });
      }
    }
  };

  const handleOffboard = (employee) => {
    setSelectedEmployee(employee);
    setShowOffboardModal(true);
  };

  const handleFormSuccess = () => {
    setShowEmployeeForm(false);
    setSelectedEmployee(null);
    loadAllData(); // Reload all data after form submission (add/edit)
  };

  const handleOffboardComplete = () => {
    setShowOffboardModal(false);
    setSelectedEmployee(null);
    loadAllData(); // Reload all data after offboarding
  };

  return (
    <div className="space-y-6">
      <Card className="neu-card">
        <CardHeader className="pb-4 flex flex-row items-center justify-between">
          <CardTitle className="text-xl font-bold text-neu-text-primary flex items-center gap-2">
            <UserIcon className="w-5 h-5" />
            Employees ({filteredEmployees.length})
          </CardTitle>
          <div className="flex gap-3">
            {branches.length > 0 && (
              <Select value={selectedBranch} onValueChange={setSelectedBranch}>
                <SelectTrigger className="w-48 neu-button border-none">
                  <SelectValue placeholder="Filter by branch" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Branches</SelectItem>
                  {branches.map(branch => (
                    <SelectItem key={branch.id} value={branch.id}>
                      {branch.branch_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Button className="neu-button-interactive" onClick={handleCreateNew}>
              <Plus className="w-4 h-4 mr-2" />
              Add Employee
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array(5).fill(0).map((_, i) => (
                <div key={i} className="flex items-center space-x-4">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-6 w-20 rounded-full" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-8 w-16" />
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead>Employee ID</TableHead>
                    <TableHead>Full Name</TableHead>
                    <TableHead>Position</TableHead>
                    <TableHead>Branch</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEmployees.length > 0 ? filteredEmployees.map((employee) => (
                    <TableRow key={employee.id} className={!employee.is_active ? 'bg-slate-50/50 text-slate-500' : ''}>
                      <TableCell className="font-medium">{employee.employee_id}</TableCell>
                      <TableCell>{employee.full_name}</TableCell>
                      <TableCell>{employee.position}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {getBranchName(employee.branch_id)}
                        </Badge>
                      </TableCell>
                      <TableCell>{employee.email}</TableCell>
                      <TableCell>{employee.phone}</TableCell>
                      <TableCell>
                        {employee.is_active
                          ? <Badge variant="secondary" className="bg-green-100 text-green-800">Active</Badge>
                          : <Badge variant="secondary" className={`${statusBadgeColors[employee.termination_reason] || statusBadgeColors.other} capitalize`}>
                            {employee.termination_reason?.replace(/_/g, ' ') || 'Inactive'}
                          </Badge>
                        }
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleEdit(employee)}>
                              <Edit className="mr-2 h-4 w-4" />
                              <span>Edit</span>
                            </DropdownMenuItem>
                            {branches.length > 0 && (
                              <DropdownMenuItem onClick={() => {
                                setEmployeeToMove(employee);
                                setShowMoveModal(true);
                              }}>
                                <Building2 className="mr-2 h-4 w-4" />
                                <span>Move to Branch</span>
                              </DropdownMenuItem>
                            )}
                            {employee.is_active && (
                              <DropdownMenuItem onClick={() => handleOffboard(employee)} className="text-orange-600 focus:text-orange-700">
                                <PowerOff className="mr-2 h-4 w-4" />
                                <span>Offboard Employee</span>
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem onClick={() => handleDelete(employee)} className="text-red-600 focus:text-red-700">
                              <Trash2 className="mr-2 h-4 w-4" />
                              <span>Delete</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )) : (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8 text-slate-500">
                        {selectedBranch === 'all'
                          ? "No employees found. Add your first employee to get started."
                          : `No employees found in ${getBranchName(selectedBranch)}.`
                        }
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {showEmployeeForm && (
        <EmployeeForm
          employee={selectedEmployee}
          nextEmployeeId={nextEmployeeId}
          onSave={handleFormSuccess}
          onClose={() => setShowEmployeeForm(false)}
        />
      )}

      {/* Move Employee Modal */}
      <Dialog open={showMoveModal} onOpenChange={setShowMoveModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Move Employee to Branch</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p>Move <strong>{employeeToMove?.full_name}</strong> to a different branch:</p>

            <div>
              <Label>Current Branch</Label>
              <div className="p-2 bg-gray-100 rounded">
                {getBranchName(employeeToMove?.branch_id)}
              </div>
            </div>

            <div>
              <Label htmlFor="targetBranchSelect">New Branch</Label>
              <Select value={targetBranch} onValueChange={setTargetBranch}>
                <SelectTrigger id="targetBranchSelect">
                  <SelectValue placeholder="Select target branch" />
                </SelectTrigger>
                <SelectContent>
                  {branches.filter(b => b.id !== employeeToMove?.branch_id).map(branch => (
                    <SelectItem key={branch.id} value={branch.id}>
                      {branch.branch_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowMoveModal(false)}>
                Cancel
              </Button>
              <Button onClick={handleMoveEmployee} disabled={!targetBranch}>
                Move Employee
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <OffboardEmployeeModal
        employee={selectedEmployee}
        open={showOffboardModal}
        onOpenChange={setShowOffboardModal}
        onComplete={handleOffboardComplete}
      />
    </div>
  );
}
