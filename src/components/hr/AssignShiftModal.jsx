import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { Schedule } from '@/api/entities/Schedule';
import { Shift } from '@/api/entities/Shift';

// ITEM 6: Provide guidance when creating schedule without shifts
export default function AssignShiftModal({ employees, selectedDate, isOpen, onClose, onSuccess }) {
    const [shifts, setShifts] = useState([]);
    const [selectedEmployee, setSelectedEmployee] = useState('');
    const [selectedShift, setSelectedShift] = useState('');
    const [notes, setNotes] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showShiftsWarning, setShowShiftsWarning] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        if (isOpen) {
            loadShifts();
            setSelectedEmployee('');
            setSelectedShift('');
            setNotes('');
        }
    }, [isOpen]);

    const loadShifts = async () => {
        try {
            const shiftsList = await Shift.list();
            setShifts(shiftsList || []);
            
            // ITEM 6: Show warning if no shifts exist
            if (!shiftsList || shiftsList.length === 0) {
                setShowShiftsWarning(true);
            } else {
                setShowShiftsWarning(false);
            }
        } catch (error) {
            console.error('Error loading shifts:', error);
            setShifts([]);
            setShowShiftsWarning(true);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (showShiftsWarning) {
            toast({
                title: "Cannot Assign Shift",
                description: "Please create shifts before assigning them to employees.",
                variant: "destructive"
            });
            return;
        }
        
        setIsSubmitting(true);

        try {
            if (!selectedEmployee || !selectedShift || !selectedDate) {
                toast({
                    title: "Validation Error",
                    description: "Please select an employee, shift, and date.",
                    variant: "destructive"
                });
                return;
            }

            const employee = employees.find(emp => emp.id === selectedEmployee);
            const shift = shifts.find(s => s.id === selectedShift);

            const scheduleData = {
                employee_id: selectedEmployee,
                shift_id: selectedShift,
                date: selectedDate.toISOString().split('T')[0],
                notes: notes.trim()
            };

            await Schedule.create(scheduleData);

            toast({
                title: "Success",
                description: `${employee?.full_name} assigned to ${shift?.shift_name} on ${selectedDate.toLocaleDateString()}.`,
            });

            onSuccess();
        } catch (error) {
            console.error('Error assigning shift:', error);
            toast({
                title: "Error",
                description: error.message || "Failed to assign shift.",
                variant: "destructive"
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCreateShiftsFirst = () => {
        onClose();
        // This would ideally navigate to the shifts management section
        toast({
            title: "Create Shifts First",
            description: "Go to HR Management → Scheduling → Manage Shifts to create shifts first.",
            duration: 5000
        });
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        Assign Shift for {selectedDate?.toLocaleDateString()}
                    </DialogTitle>
                </DialogHeader>

                {showShiftsWarning ? (
                    <div className="py-4">
                        <Alert className="border-orange-200 bg-orange-50">
                            <AlertCircle className="h-4 w-4 text-orange-600" />
                            <AlertDescription className="text-orange-800">
                                <strong>Please create shifts first!</strong>
                                <br />
                                You need to create shifts before you can assign them to employees. 
                                Shifts define work hours like "Morning Shift (9AM-5PM)" or "Night Shift (6PM-2AM)".
                            </AlertDescription>
                        </Alert>
                        
                        <div className="flex justify-end gap-3 mt-6">
                            <Button variant="outline" onClick={onClose}>
                                Cancel
                            </Button>
                            <Button onClick={handleCreateShiftsFirst} className="bg-orange-600 hover:bg-orange-700">
                                Create Shifts First
                            </Button>
                        </div>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4 py-4">
                        <div>
                            <Label htmlFor="employee">Employee *</Label>
                            <Select value={selectedEmployee} onValueChange={setSelectedEmployee} required>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select an employee" />
                                </SelectTrigger>
                                <SelectContent>
                                    {employees.filter(emp => emp.is_active !== false).map(employee => (
                                        <SelectItem key={employee.id} value={employee.id}>
                                            {employee.full_name} - {employee.position || 'No Position'}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div>
                            <Label htmlFor="shift">Shift *</Label>
                            <Select value={selectedShift} onValueChange={setSelectedShift} required>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a shift" />
                                </SelectTrigger>
                                <SelectContent>
                                    {shifts.map(shift => (
                                        <SelectItem key={shift.id} value={shift.id}>
                                            <div className="flex items-center gap-2">
                                                <div 
                                                    className="w-3 h-3 rounded-full" 
                                                    style={{ backgroundColor: shift.color }}
                                                />
                                                {shift.shift_name} ({shift.start_time} - {shift.end_time})
                                            </div>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div>
                            <Label htmlFor="notes">Notes (Optional)</Label>
                            <textarea
                                id="notes"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Any special instructions for this shift assignment"
                                className="w-full p-2 border rounded-md resize-none"
                                rows={3}
                            />
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? 'Assigning...' : 'Assign Shift'}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}