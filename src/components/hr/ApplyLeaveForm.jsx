import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { EmployeeLeave } from "@/api/entities/EmployeeLeave";
import { format, differenceInDays } from 'date-fns';

const leaveTypes = ["annual", "sick", "maternity", "paternity", "compassionate", "unpaid"];

export default function ApplyLeaveForm({ employees, currentUser, onSave }) {
    const [formData, setFormData] = useState({
        employee_id: '',
        leave_type: '',
        start_date: null,
        end_date: null,
        reason: ''
    });
    const [totalDays, setTotalDays] = useState(0);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        if (!currentUser) return;
        const myProfile = employees.find(e => e.email === currentUser.email);
        if (myProfile) {
            setFormData(prev => ({ ...prev, employee_id: myProfile.id }));
        }
    }, [currentUser, employees]);
    
    useEffect(() => {
        if (formData.start_date && formData.end_date) {
            const days = differenceInDays(formData.end_date, formData.start_date) + 1;
            setTotalDays(days > 0 ? days : 0);
        } else {
            setTotalDays(0);
        }
    }, [formData.start_date, formData.end_date]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (totalDays <= 0) {
            toast({ title: "Invalid Dates", description: "End date must be after start date.", variant: "destructive"});
            return;
        }
        setIsSubmitting(true);
        try {
            const employee = employees.find(e => e.id === formData.employee_id);
            await EmployeeLeave.create({
                ...formData,
                employee_name: employee?.full_name || currentUser.full_name,
                total_days: totalDays,
                applied_date: new Date().toISOString().split('T')[0],
                status: 'pending'
            });
            toast({ title: "Success", description: "Leave application submitted." });
            onSave();
        } catch (error) {
            toast({ title: "Error", description: "Failed to submit application.", variant: "destructive" });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <Label htmlFor="employee">Employee</Label>
                    <Select
                        value={formData.employee_id}
                        onValueChange={(val) => setFormData(prev => ({ ...prev, employee_id: val }))}
                        disabled={currentUser?.role !== 'admin'}
                    >
                        <SelectTrigger id="employee">
                            <SelectValue placeholder="Select employee" />
                        </SelectTrigger>
                        <SelectContent>
                            {employees.map(emp => (
                                <SelectItem key={emp.id} value={emp.id}>{emp.full_name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div>
                    <Label htmlFor="leave_type">Leave Type</Label>
                    <Select
                        value={formData.leave_type}
                        onValueChange={(val) => setFormData(prev => ({ ...prev, leave_type: val }))}
                    >
                        <SelectTrigger id="leave_type">
                            <SelectValue placeholder="Select leave type" />
                        </SelectTrigger>
                        <SelectContent>
                            {leaveTypes.map(type => (
                                <SelectItem key={type} value={type} className="capitalize">{type}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div>
                    <Label>Start Date</Label>
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button variant={"outline"} className="w-full justify-start text-left font-normal">
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {formData.start_date ? format(formData.start_date, "PPP") : <span>Pick a date</span>}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                            <Calendar
                                mode="single"
                                selected={formData.start_date}
                                onSelect={(date) => setFormData(prev => ({ ...prev, start_date: date }))}
                                initialFocus
                            />
                        </PopoverContent>
                    </Popover>
                </div>
                <div>
                    <Label>End Date</Label>
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button variant={"outline"} className="w-full justify-start text-left font-normal">
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {formData.end_date ? format(formData.end_date, "PPP") : <span>Pick a date</span>}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                            <Calendar
                                mode="single"
                                selected={formData.end_date}
                                onSelect={(date) => setFormData(prev => ({ ...prev, end_date: date }))}
                                initialFocus
                            />
                        </PopoverContent>
                    </Popover>
                </div>
            </div>

            <div className="text-center text-sm font-medium text-neu-text-secondary neu-inset p-2 rounded-lg">
                Total Days: {totalDays}
            </div>

            <div>
                <Label htmlFor="reason">Reason for Leave</Label>
                <Textarea
                    id="reason"
                    placeholder="Briefly explain the reason for your leave request..."
                    value={formData.reason}
                    onChange={(e) => setFormData(prev => ({ ...prev, reason: e.target.value }))}
                />
            </div>

            <div className="flex justify-end pt-4">
                <Button type="submit" disabled={isSubmitting} className="neu-button-interactive">
                     {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Submit Application
                </Button>
            </div>
        </form>
    );
}