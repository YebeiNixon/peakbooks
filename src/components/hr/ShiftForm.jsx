import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { Shift } from '@/api/entities/Shift';

// ITEM 6: Provide guidance when dependencies are missing
export default function ShiftForm({ shift, isOpen, onClose, onSuccess }) {
    const [formData, setFormData] = useState({
        shift_name: '',
        start_time: '09:00',
        end_time: '17:00',
        color: '#3B82F6'
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        if (isOpen) {
            if (shift) {
                setFormData({
                    shift_name: shift.shift_name || '',
                    start_time: shift.start_time || '09:00',
                    end_time: shift.end_time || '17:00',
                    color: shift.color || '#3B82F6'
                });
            } else {
                setFormData({
                    shift_name: '',
                    start_time: '09:00',
                    end_time: '17:00',
                    color: '#3B82F6'
                });
            }
        }
    }, [isOpen, shift]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            // Validation
            if (!formData.shift_name.trim()) {
                toast({
                    title: "Validation Error",
                    description: "Please enter a shift name.",
                    variant: "destructive"
                });
                return;
            }

            if (!formData.start_time || !formData.end_time) {
                toast({
                    title: "Validation Error",
                    description: "Please enter both start and end times.",
                    variant: "destructive"
                });
                return;
            }

            // Validate time logic
            const startTime = new Date(`2000-01-01T${formData.start_time}:00`);
            const endTime = new Date(`2000-01-01T${formData.end_time}:00`);
            
            if (startTime >= endTime) {
                toast({
                    title: "Invalid Time Range",
                    description: "End time must be after start time.",
                    variant: "destructive"
                });
                return;
            }

            const shiftData = {
                shift_name: formData.shift_name.trim(),
                start_time: formData.start_time,
                end_time: formData.end_time,
                color: formData.color
            };

            if (shift) {
                await Shift.update(shift.id, shiftData);
                toast({
                    title: "Success",
                    description: "Shift updated successfully.",
                });
            } else {
                await Shift.create(shiftData);
                toast({
                    title: "Success",
                    description: "Shift created successfully.",
                });
            }

            onSuccess();
        } catch (error) {
            console.error('Error saving shift:', error);
            toast({
                title: "Error",
                description: error.message || "Failed to save shift.",
                variant: "destructive"
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const colorOptions = [
        { name: 'Blue', value: '#3B82F6' },
        { name: 'Green', value: '#10B981' },
        { name: 'Purple', value: '#8B5CF6' },
        { name: 'Red', value: '#EF4444' },
        { name: 'Orange', value: '#F59E0B' },
        { name: 'Pink', value: '#EC4899' }
    ];

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{shift ? 'Edit Shift' : 'Create New Shift'}</DialogTitle>
                </DialogHeader>
                
                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    <div>
                        <Label htmlFor="shift_name">Shift Name *</Label>
                        <Input
                            id="shift_name"
                            value={formData.shift_name}
                            onChange={(e) => setFormData(prev => ({ ...prev, shift_name: e.target.value }))}
                            placeholder="e.g., Morning Shift, Night Shift"
                            required
                        />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="start_time">Start Time *</Label>
                            <Input
                                id="start_time"
                                type="time"
                                value={formData.start_time}
                                onChange={(e) => setFormData(prev => ({ ...prev, start_time: e.target.value }))}
                                required
                            />
                        </div>
                        <div>
                            <Label htmlFor="end_time">End Time *</Label>
                            <Input
                                id="end_time"
                                type="time"
                                value={formData.end_time}
                                onChange={(e) => setFormData(prev => ({ ...prev, end_time: e.target.value }))}
                                required
                            />
                        </div>
                    </div>
                    
                    <div>
                        <Label>Color</Label>
                        <div className="flex gap-2 mt-2">
                            {colorOptions.map(color => (
                                <button
                                    key={color.value}
                                    type="button"
                                    className={`w-8 h-8 rounded-full border-2 ${
                                        formData.color === color.value ? 'border-gray-800' : 'border-gray-300'
                                    }`}
                                    style={{ backgroundColor: color.value }}
                                    onClick={() => setFormData(prev => ({ ...prev, color: color.value }))}
                                    title={color.name}
                                />
                            ))}
                        </div>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? 'Saving...' : (shift ? 'Update Shift' : 'Create Shift')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}