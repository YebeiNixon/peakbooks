import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from '@/components/ui/use-toast';
import { EmployeeGoal } from '@/api/entities/EmployeeGoal';
import { User } from '@/api/entities';
import { format, addMonths } from 'date-fns';

export default function GoalForm({ employee, onSave, onCancel }) {
    const [goal, setGoal] = useState({
        employee_id: employee?.id || '',
        employee_name: employee?.full_name || '',
        goal_title: '',
        goal_description: '',
        category: 'productivity',
        target_value: '',
        current_progress: 0,
        start_date: format(new Date(), 'yyyy-MM-dd'),
        due_date: format(addMonths(new Date(), 3), 'yyyy-MM-dd'),
        priority: 'medium',
        status: 'not_started',
        assigned_by: '',
        notes: ''
    });
    const { toast } = useToast();

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const user = await User.me();
            await EmployeeGoal.create({
                ...goal,
                assigned_by: user.full_name
            });
            toast({ title: "Success", description: "Goal set successfully." });
            onSave();
        } catch (error) {
            toast({ title: "Error", description: "Failed to set goal.", variant: "destructive" });
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <Label>Goal Title</Label>
                <Input
                    value={goal.goal_title}
                    onChange={e => setGoal({ ...goal, goal_title: e.target.value })}
                    placeholder="e.g., Increase monthly sales by 20%"
                    required
                />
            </div>
            
            <div>
                <Label>Description</Label>
                <Textarea
                    value={goal.goal_description}
                    onChange={e => setGoal({ ...goal, goal_description: e.target.value })}
                    placeholder="Detailed description of what needs to be achieved..."
                    className="h-24"
                />
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div>
                    <Label>Category</Label>
                    <Select value={goal.category} onValueChange={value => setGoal({ ...goal, category: value })}>
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="sales">Sales</SelectItem>
                            <SelectItem value="productivity">Productivity</SelectItem>
                            <SelectItem value="skill_development">Skill Development</SelectItem>
                            <SelectItem value="customer_service">Customer Service</SelectItem>
                            <SelectItem value="teamwork">Teamwork</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                
                <div>
                    <Label>Priority</Label>
                    <Select value={goal.priority} onValueChange={value => setGoal({ ...goal, priority: value })}>
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="high">High</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="low">Low</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div>
                <Label>Target Value</Label>
                <Input
                    value={goal.target_value}
                    onChange={e => setGoal({ ...goal, target_value: e.target.value })}
                    placeholder="e.g., Achieve KES 500,000 in monthly sales"
                />
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div>
                    <Label>Start Date</Label>
                    <Input
                        type="date"
                        value={goal.start_date}
                        onChange={e => setGoal({ ...goal, start_date: e.target.value })}
                        required
                    />
                </div>
                
                <div>
                    <Label>Due Date</Label>
                    <Input
                        type="date"
                        value={goal.due_date}
                        onChange={e => setGoal({ ...goal, due_date: e.target.value })}
                        required
                    />
                </div>
            </div>

            <div>
                <Label>Notes</Label>
                <Textarea
                    value={goal.notes}
                    onChange={e => setGoal({ ...goal, notes: e.target.value })}
                    placeholder="Additional notes or instructions..."
                    className="h-20"
                />
            </div>

            <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
                <Button type="submit">Set Goal</Button>
            </div>
        </form>
    );
}