
import React, { useState, useEffect, useCallback } from 'react';
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, ChevronLeft, ChevronRight, Clock, Trash2, Edit } from "lucide-react";
import { Employee } from '@/api/entities';
import { Shift } from '@/api/entities/Shift';
import { Schedule } from '@/api/entities/Schedule';
import { EmployeeLeave } from '@/api/entities/EmployeeLeave';
import { addDays, subDays, startOfWeek, format, isEqual, isWithinInterval } from 'date-fns';
import ShiftForm from './ShiftForm';
import AssignShiftModal from './AssignShiftModal';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function SchedulingTab() {
    const [shifts, setShifts] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [schedules, setSchedules] = useState([]);
    const [leaveRequests, setLeaveRequests] = useState([]);
    const [currentDate, setCurrentDate] = useState(new Date());
    const [isLoading, setIsLoading] = useState(true);
    const [isShiftFormOpen, setIsShiftFormOpen] = useState(false);
    const [isAssignModalOpen, setIsAssignModalOpen] = useState(false); // Renamed from showAssignModal for consistency
    const [selectedShift, setSelectedShift] = useState(null);
    const [selectedDate, setSelectedDate] = useState(null);
    const { toast } = useToast();

    const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
    const weekDays = Array.from({ length: 7 }).map((_, i) => addDays(weekStart, i));

    const loadSchedulingData = async () => {
        setIsLoading(true);
        try {
            const [employeesData, shiftsData, schedulesData, leaveData] = await Promise.all([
                Employee.list(), // Changed from filter({ is_active: true })
                Shift.list(),
                Schedule.list(),
                EmployeeLeave.filter({ status: 'approved' }) // Retained as it's used by AssignShiftModal
            ]);

            setEmployees(employeesData || []);
            setShifts(shiftsData || []);
            setSchedules(schedulesData || []);
            setLeaveRequests(leaveData || []);
        } catch (error) {
            console.error('Error loading scheduling data:', error);
            toast({ title: "Error", description: "Could not fetch scheduling data.", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadSchedulingData();
    }, []); // Removed loadSchedulingData from dependency array as it's not memoized and doesn't depend on external state

    const handleOpenAssignModal = (date) => {
        setSelectedDate(date);
        setIsAssignModalOpen(true);
    };

    const handleDeleteSchedule = async (scheduleId) => {
        if (window.confirm("Are you sure you want to remove this shift assignment?")) {
            try {
                await Schedule.delete(scheduleId);
                toast({ title: "Success", description: "Shift assignment removed." });
                loadSchedulingData(); // Call loadSchedulingData instead of fetchData
            } catch (error) {
                toast({ title: "Error", description: "Failed to remove assignment.", variant: "destructive" });
            }
        }
    };
    
    const handleEditShift = (shift) => {
        setSelectedShift(shift);
        setIsShiftFormOpen(true);
    };
    
    const handleAddNewShift = () => {
        setSelectedShift(null);
        setIsShiftFormOpen(true);
    }

    return (
        <div className="space-y-6">
            <Tabs defaultValue="schedule" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="schedule">Weekly Schedule</TabsTrigger>
                    <TabsTrigger value="shifts">Manage Shifts</TabsTrigger>
                </TabsList>

                <TabsContent value="schedule">
                    <Card className="neu-card">
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <CardTitle>Weekly Schedule</CardTitle>
                                <div className="flex items-center gap-4">
                                    <Button variant="outline" className="neu-button" onClick={() => setCurrentDate(subDays(currentDate, 7))}>
                                        <ChevronLeft className="w-4 h-4 mr-2" /> Previous Week
                                    </Button>
                                    <span className="font-medium text-neu-text-primary">
                                        {format(weekStart, 'MMM dd')} - {format(addDays(weekStart, 6), 'MMM dd, yyyy')}
                                    </span>
                                    <Button variant="outline" className="neu-button" onClick={() => setCurrentDate(addDays(currentDate, 7))}>
                                        Next Week <ChevronRight className="w-4 h-4 ml-2" />
                                    </Button>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-7 gap-1">
                                {weekDays.map(day => (
                                    <div key={day.toString()} className="neu-inset p-4 rounded-lg space-y-3">
                                        <h3 className="font-bold text-center">{format(day, 'EEE')}</h3>
                                        <p className="text-sm text-center text-neu-text-secondary">{format(day, 'dd')}</p>
                                        <div className="space-y-2">
                                            {schedules.filter(s => isEqual(new Date(s.date), day)).map(schedule => {
                                                const shift = shifts.find(sh => sh.id === schedule.shift_id);
                                                const employee = employees.find(e => e.id === schedule.employee_id);
                                                return (
                                                    <div key={schedule.id} className="neu-card p-2 rounded-md text-xs relative group" style={{ borderLeft: `4px solid ${shift?.color}` }}>
                                                        <p className="font-semibold">{employee?.full_name}</p>
                                                        <p className="text-neu-text-secondary">{shift?.shift_name}</p>
                                                        <Button
                                                            variant="destructive"
                                                            size="icon"
                                                            className="h-6 w-6 absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                                            onClick={() => handleDeleteSchedule(schedule.id)}
                                                        >
                                                            <Trash2 className="w-3 h-3" />
                                                        </Button>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                        <Button size="sm" variant="outline" className="w-full neu-button mt-2" onClick={() => handleOpenAssignModal(day)}>
                                            <Plus className="w-4 h-4 mr-1" /> Assign
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Fixed Assign Shift Modal */}
                    <AssignShiftModal 
                        open={isAssignModalOpen} // Using 'open' prop as per outline, mapping to existing state
                        onOpenChange={setIsAssignModalOpen}
                        date={selectedDate} // Keeping 'date' prop as per existing AssignShiftModal usage
                        employees={employees}
                        shifts={shifts} // FIXED: Pass shifts data
                        schedules={schedules} // Retained as AssignShiftModal might need this
                        leaveRequests={leaveRequests} // Retained as AssignShiftModal might need this
                        onSave={() => { // Keeping 'onSave' prop as per existing AssignShiftModal, calling loadSchedulingData
                            setIsAssignModalOpen(false);
                            loadSchedulingData();
                        }}
                    />
                </TabsContent>

                <TabsContent value="shifts">
                    <Card className="neu-card">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle>Manage Shifts</CardTitle>
                                <CardDescription>Define reusable shift templates for your business.</CardDescription>
                            </div>
                            <Dialog open={isShiftFormOpen} onOpenChange={setIsShiftFormOpen}>
                                <DialogTrigger asChild>
                                    <Button className="neu-button-interactive" onClick={handleAddNewShift}>
                                        <Plus className="w-4 h-4 mr-2" /> Create New Shift
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>{selectedShift ? 'Edit Shift' : 'Create New Shift'}</DialogTitle>
                                    </DialogHeader>
                                    <ShiftForm
                                        shiftToEdit={selectedShift}
                                        onSave={() => {
                                            setIsShiftFormOpen(false);
                                            loadSchedulingData(); // Call loadSchedulingData instead of fetchData
                                        }}
                                    />
                                </DialogContent>
                            </Dialog>
                        </CardHeader>
                        <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {shifts.map(shift => (
                                <div key={shift.id} className="neu-inset p-4 rounded-lg flex justify-between items-center" style={{ borderLeft: `5px solid ${shift.color || '#ccc'}` }}>
                                    <div>
                                        <p className="font-bold">{shift.shift_name}</p>
                                        <p className="text-sm text-neu-text-secondary">{shift.start_time} - {shift.end_time}</p>
                                    </div>
                                    <Button variant="ghost" size="icon" onClick={() => handleEditShift(shift)}>
                                        <Edit className="w-4 h-4"/>
                                    </Button>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}
