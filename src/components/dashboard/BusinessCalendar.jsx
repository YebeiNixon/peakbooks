import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Calendar, Plus, Edit, Check, Trash2, Clock, Loader2 } from 'lucide-react';
import { format, startOfMonth, endOfMonth, isSameMonth, isSameDay, addDays, getDay, set } from 'date-fns';
import { useToast } from '@/components/ui/use-toast';
import { User } from '@/api/entities';

// Simple approach - just don't load Reminder and show basic calendar
const isReminderAvailable = false; // Set to false to disable reminder functionality

export default function BusinessCalendar() {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [events, setEvents] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingReminder, setEditingReminder] = useState(null);
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const { toast } = useToast();

    const initialFormData = {
        title: '',
        description: '',
        due_date: format(new Date(), 'yyyy-MM-dd'),
        due_time: '09:00',
        priority: 'medium'
    };
    const [formData, setFormData] = useState(initialFormData);

    const loadCalendarData = useCallback(async (currentUser) => {
        setLoading(true);
        try {
            // For now, just set empty events since Reminder entity has issues
            setEvents([]);
        } catch (error) {
            console.warn('Could not load calendar data:', error.message);
            setEvents([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const fetchUserAndData = async () => {
            try {
                const userData = await User.me();
                setUser(userData);
                await loadCalendarData(userData);
            } catch (error) {
                console.error("Failed to get user for calendar", error);
                setLoading(false);
            }
        };
        fetchUserAndData();
    }, [loadCalendarData]);
    
    const handleSaveReminder = async () => {
        toast({ title: "Calendar Unavailable", description: "Calendar features are temporarily unavailable.", variant: "default" });
        return;
    };

    const handleEditReminder = (reminder) => {
        return; // Disabled for now
    };

    const handleDeleteReminder = async (reminderId) => {
        return; // Disabled for now
    };

    const getDaysInMonth = () => {
        const start = startOfMonth(currentDate);
        const end = endOfMonth(currentDate);
        const days = [];
        let day = addDays(start, -getDay(start));
        while (day <= addDays(end, 6 - getDay(end))) {
            days.push(day);
            day = addDays(day, 1);
        }
        return days;
    };

    const getPriorityColor = (priority) => {
        switch (priority) {
            case 'high': return 'bg-red-100 text-red-800 border-red-200';
            case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
            case 'low': return 'bg-green-100 text-green-800 border-green-200';
            default: return 'bg-gray-100 text-gray-800 border-gray-200';
        }
    };
    
    const closeModal = () => {
        setIsModalOpen(false);
        setEditingReminder(null);
        setFormData(initialFormData);
    };
    
    if (loading) {
        return (
            <Card className="neu-card h-full flex items-center justify-center">
                 <Loader2 className="w-8 h-8 animate-spin text-neu-accent" />
            </Card>
        );
    }

    // Show simplified calendar
    return (
        <Card className="neu-card h-full">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Calendar className="w-5 h-5" />
                    Business Calendar
                </CardTitle>
                <p className="text-sm text-neu-text-secondary">Calendar features temporarily unavailable</p>
            </CardHeader>
            <CardContent className="flex items-center justify-center h-48">
                <div className="text-center text-neu-text-secondary">
                    <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>Calendar functionality will be available soon</p>
                </div>
            </CardContent>
        </Card>
    );
}