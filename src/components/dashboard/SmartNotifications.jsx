
import React, { useState, useEffect, useCallback } from 'react';
import { Bell, X, AlertTriangle, Info, CheckCircle, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator,
    DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { motion, AnimatePresence } from 'framer-motion';

export default function SmartNotifications({ user, notifications = [], invoices = [] }) {
    const [reminderEntity, setReminderEntity] = useState(null);
    const [dueReminders, setDueReminders] = useState([]);
    const [overdueReminders, setOverdueReminders] = useState([]);
    const [isOpen, setIsOpen] = useState(false);
    const [reminderError, setReminderError] = useState(false);

    useEffect(() => {
        const loadReminderModule = async () => {
            try {
                // Dynamically import the Reminder entity inside useEffect
                const module = await import('@/api/entities');
                // Store the actual Reminder class in state
                setReminderEntity(() => module.Reminder); 
            } catch (error) {
                console.warn('Reminder entity module could not be loaded:', error);
                setReminderError(true);
                setReminderEntity(null);
            }
        };
        loadReminderModule();
    }, []); // This effect runs only once when the component mounts

    const loadDueReminders = useCallback(async () => {
        // Check if the reminderEntity has been loaded into state
        if (!reminderEntity || !user?.email) {
            return;
        }

        try {
            setReminderError(false);
            const userReminders = await reminderEntity.filter({ user_email: user.email });
            const now = new Date();
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

            const due = [];
            const overdue = [];

            userReminders.forEach(reminder => {
                if (reminder.status === 'dismissed') return;

                const dueDate = new Date(reminder.due_date);
                const reminderDate = new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate());

                if (reminderDate.getTime() === today.getTime()) {
                    due.push(reminder);
                } else if (reminderDate < today) {
                    overdue.push(reminder);
                }
            });

            setDueReminders(due);
            setOverdueReminders(overdue);
        } catch (error) {
            console.warn('Could not load reminders:', error.message);
            setReminderError(true);
            setDueReminders([]);
            setOverdueReminders([]);
        }
    }, [user?.email, reminderEntity]); // Depend on reminderEntity

    useEffect(() => {
        // This effect runs once the reminderEntity is successfully loaded
        if (reminderEntity) {
            loadDueReminders();
            const interval = setInterval(loadDueReminders, 60000);
            return () => clearInterval(interval);
        }
    }, [reminderEntity, loadDueReminders]);

    // Calculate total notifications with red indicator
    const totalNotifications = notifications.length + dueReminders.length + overdueReminders.length;
    const urgentCount = overdueReminders.length + notifications.filter(n => n.type === 'warning').length;

    const getIcon = (type) => {
        switch (type) {
            case 'warning': return <AlertTriangle className="w-4 h-4 text-orange-500" />;
            case 'info': return <Info className="w-4 h-4 text-blue-500" />;
            case 'success': return <CheckCircle className="w-4 h-4 text-green-500" />;
            default: return <Bell className="w-4 h-4 text-neu-text-secondary" />;
        }
    };

    const dismissReminder = async (reminderId) => {
        if (!reminderEntity) return;
        
        try {
            await reminderEntity.update(reminderId, { status: 'dismissed' });
            loadDueReminders();
        } catch (error) {
            console.error('Error dismissing reminder:', error);
        }
    };

    return (
        <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    className="relative neu-button rounded-xl"
                >
                    <Bell className="w-5 h-5 text-neu-text-secondary" />
                    {totalNotifications > 0 && (
                        <Badge
                            className={`absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-xs rounded-full border-2 border-neu-base ${
                                urgentCount > 0 
                                    ? 'bg-red-500 text-white' 
                                    : 'bg-blue-500 text-white'
                            }`}
                        >
                            {totalNotifications > 9 ? '9+' : totalNotifications}
                        </Badge>
                    )}
                </Button>
            </DropdownMenuTrigger>
            
            <DropdownMenuContent align="end" className="w-96 neu-card border-none max-h-96 overflow-y-auto">
                <DropdownMenuLabel className="flex items-center justify-between">
                    <span>Notifications</span>
                    {totalNotifications > 0 && (
                        <Badge className="neu-button border-0 text-neu-accent">
                            {totalNotifications}
                        </Badge>
                    )}
                </DropdownMenuLabel>
                
                <DropdownMenuSeparator />
                
                <div className="max-h-80 overflow-y-auto">
                    {/* Only show reminders if no error and reminderEntity has loaded */}
                    {!reminderError && reminderEntity && (
                        <>
                            {/* Overdue Reminders */}
                            {overdueReminders.map((reminder) => (
                                <DropdownMenuItem key={`overdue-${reminder.id}`} className="p-0">
                                    <div className="w-full p-3 hover:bg-gray-50 rounded-lg">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-start gap-3 flex-1">
                                                <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5" />
                                                <div className="flex-1 min-w-0">
                                                    <p className="font-medium text-sm text-neu-text-primary truncate">
                                                        {reminder.title}
                                                    </p>
                                                    <p className="text-xs text-red-600 mt-1">
                                                        Overdue - {new Date(reminder.due_date).toLocaleDateString()}
                                                    </p>
                                                    {reminder.description && (
                                                        <p className="text-xs text-neu-text-secondary mt-1 truncate">
                                                            {reminder.description}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-6 w-6 p-0"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    dismissReminder(reminder.id);
                                                }}
                                            >
                                                <X className="h-3 w-3" />
                                            </Button>
                                        </div>
                                    </div>
                                </DropdownMenuItem>
                            ))}

                            {/* Due Today Reminders */}
                            {dueReminders.map((reminder) => (
                                <DropdownMenuItem key={`due-${reminder.id}`} className="p-0">
                                    <div className="w-full p-3 hover:bg-gray-50 rounded-lg">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-start gap-3 flex-1">
                                                <Clock className="w-4 h-4 text-orange-500 mt-0.5" />
                                                <div className="flex-1 min-w-0">
                                                    <p className="font-medium text-sm text-neu-text-primary truncate">
                                                        {reminder.title}
                                                    </p>
                                                    <p className="text-xs text-orange-600 mt-1">
                                                        Due today - {new Date(reminder.due_date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                                    </p>
                                                    {reminder.description && (
                                                        <p className="text-xs text-neu-text-secondary mt-1 truncate">
                                                            {reminder.description}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-6 w-6 p-0"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    dismissReminder(reminder.id);
                                                }}
                                            >
                                                <X className="h-3 w-3" />
                                            </Button>
                                        </div>
                                    </div>
                                </DropdownMenuItem>
                            ))}
                        </>
                    )}

                    {/* Business Notifications */}
                    {notifications.map((notification) => (
                        <DropdownMenuItem key={notification.id} className="p-0">
                            <div className="w-full p-3 hover:bg-gray-50 rounded-lg">
                                <div className="flex items-start gap-3">
                                    {getIcon(notification.type)}
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium text-sm text-neu-text-primary">
                                            {notification.title}
                                        </p>
                                        <p className="text-xs text-neu-text-secondary mt-1">
                                            {notification.message}
                                        </p>
                                        {notification.action && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="text-xs p-0 h-auto mt-2 text-neu-accent"
                                                onClick={notification.onClick}
                                            >
                                                {notification.action}
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </DropdownMenuItem>
                    ))}

                    {/* Profile Completion Notification */}
                    {user && !user.company_id && (
                        <DropdownMenuItem className="p-0">
                            <div className="w-full p-3 hover:bg-gray-50 rounded-lg">
                                <div className="flex items-start gap-3">
                                    <Info className="w-4 h-4 text-blue-500 mt-0.5" />
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium text-sm text-neu-text-primary">
                                            Complete Your Profile
                                        </p>
                                        <p className="text-xs text-neu-text-secondary mt-1">
                                            Please complete your profile under settings to unlock all features.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </DropdownMenuItem>
                    )}

                    {totalNotifications === 0 && (
                        <div className="p-6 text-center">
                            <Bell className="w-8 h-8 text-neu-text-secondary mx-auto mb-2 opacity-50" />
                            <p className="text-sm text-neu-text-secondary">No notifications</p>
                        </div>
                    )}
                </div>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
