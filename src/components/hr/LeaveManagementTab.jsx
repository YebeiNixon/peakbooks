import React, { useState, useEffect, useCallback } from 'react';
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Check, X, MoreVertical, Filter, RefreshCw, Loader2 } from "lucide-react";
import { Employee } from '@/api/entities';
import { EmployeeLeave } from '@/api/entities/EmployeeLeave';
import { User } from '@/api/entities';
import ApplyLeaveForm from './ApplyLeaveForm';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

const statusBadges = {
    pending: 'bg-yellow-100 text-yellow-800',
    approved: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
    cancelled: 'bg-gray-100 text-gray-800',
};

export default function LeaveManagementTab() {
    const [leaveRequests, setLeaveRequests] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [currentUser, setCurrentUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const { toast } = useToast();

    const isManager = currentUser?.app_role === 'Manager' || currentUser?.app_role === 'Director' || currentUser?.role === 'admin';

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        try {
            const [user, empData, leaveData] = await Promise.all([
                User.me(),
                Employee.list(),
                EmployeeLeave.list()
            ]);
            setCurrentUser(user);
            setEmployees(empData || []);
            
            if (user?.app_role === 'Manager' || user?.app_role === 'Director' || user?.role === 'admin') {
                setLeaveRequests(leaveData || []);
            } else {
                const myEmployeeProfile = empData.find(e => e.email === user.email);
                if (myEmployeeProfile) {
                    setLeaveRequests(leaveData.filter(l => l.employee_id === myEmployeeProfile.id) || []);
                } else {
                    setLeaveRequests([]);
                }
            }
        } catch (error) {
            toast({ title: "Error", description: "Could not fetch leave data.", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleUpdateRequest = async (request, status, rejectionReason = '') => {
        try {
            await EmployeeLeave.update(request.id, {
                status,
                approved_by: currentUser.full_name,
                approved_date: new Date().toISOString().split('T')[0],
                rejection_reason: rejectionReason,
            });
            toast({ title: "Success", description: `Leave request has been ${status}.` });
            fetchData();
        } catch (error) {
            toast({ title: "Error", description: "Failed to update leave request.", variant: "destructive" });
        }
    };
    
    const handleRejectWithReason = (request) => {
        const reason = prompt("Please provide a reason for rejection:");
        if (reason) {
            handleUpdateRequest(request, 'rejected', reason);
        }
    };

    return (
        <Card className="neu-card">
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle>Leave Requests</CardTitle>
                    <CardDescription>Manage and track all employee leave applications.</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                     <Button variant="ghost" size="icon" onClick={fetchData} disabled={isLoading} className="neu-button">
                        {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                    </Button>
                    <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                        <DialogTrigger asChild>
                            <Button className="neu-button-interactive">
                                <Plus className="w-4 h-4 mr-2" /> Apply for Leave
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>New Leave Application</DialogTitle>
                            </DialogHeader>
                            <ApplyLeaveForm 
                                employees={employees}
                                currentUser={currentUser}
                                onSave={() => {
                                    setIsFormOpen(false);
                                    fetchData();
                                }}
                            />
                        </DialogContent>
                    </Dialog>
                </div>
            </CardHeader>
            <CardContent>
                 <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Employee</TableHead>
                            <TableHead>Leave Type</TableHead>
                            <TableHead>Dates</TableHead>
                            <TableHead>Days</TableHead>
                            <TableHead>Status</TableHead>
                            {isManager && <TableHead className="text-right">Actions</TableHead>}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                           Array.from({ length: 5 }).map((_, i) => (
                               <TableRow key={i}>
                                   <TableCell colSpan={isManager ? 6 : 5} className="h-12 text-center">
                                       <Loader2 className="mx-auto h-6 w-6 animate-spin text-neu-text-secondary" />
                                   </TableCell>
                               </TableRow>
                           ))
                        ) : leaveRequests.length > 0 ? (
                            leaveRequests.map(req => (
                                <TableRow key={req.id}>
                                    <TableCell>{req.employee_name}</TableCell>
                                    <TableCell className="capitalize">{req.leave_type}</TableCell>
                                    <TableCell>{format(new Date(req.start_date), 'MMM dd, yyyy')} - {format(new Date(req.end_date), 'MMM dd, yyyy')}</TableCell>
                                    <TableCell>{req.total_days}</TableCell>
                                    <TableCell>
                                        <Badge className={`${statusBadges[req.status]}`}>{req.status}</Badge>
                                    </TableCell>
                                    {isManager && (
                                        <TableCell className="text-right">
                                            {req.status === 'pending' && (
                                                <div className="flex gap-2 justify-end">
                                                    <Button size="sm" variant="success" onClick={() => handleUpdateRequest(req, 'approved')}>
                                                        <Check className="w-4 h-4" />
                                                    </Button>
                                                    <Button size="sm" variant="destructive" onClick={() => handleRejectWithReason(req)}>
                                                        <X className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            )}
                                        </TableCell>
                                    )}
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={isManager ? 6 : 5} className="h-24 text-center">No leave requests found.</TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}