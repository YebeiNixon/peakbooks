import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { PerformanceReview } from '@/api/entities/PerformanceReview';
import { Star } from 'lucide-react';
import { addMonths, format } from 'date-fns';

const performanceAreas = [
    'Quality of Work',
    'Productivity',
    'Communication',
    'Teamwork',
    'Initiative',
    'Problem Solving',
    'Attendance & Punctuality',
    'Customer Service'
];

const StarRating = ({ rating, onRatingChange }) => (
    <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map(star => (
            <button
                key={star}
                type="button"
                onClick={() => onRatingChange(star)}
                className={`transition-colors ${star <= rating ? 'text-yellow-400' : 'text-gray-300'}`}
            >
                <Star className="w-5 h-5 fill-current" />
            </button>
        ))}
    </div>
);

export default function PerformanceReviewForm({ employee, onSave, onCancel }) {
    const [review, setReview] = useState({
        employee_id: employee?.id || '',
        employee_name: employee?.full_name || '',
        review_period_start: format(new Date(), 'yyyy-MM-dd'),
        review_period_end: format(new Date(), 'yyyy-MM-dd'),
        review_type: 'quarterly',
        reviewer_name: '',
        overall_rating: 3,
        performance_areas: performanceAreas.map(area => ({
            area_name: area,
            rating: 3,
            comments: '',
            improvement_needed: false
        })),
        achievements: [''],
        areas_for_improvement: [''],
        goals_for_next_period: [{ goal: '', deadline: '', priority: 'medium' }],
        manager_comments: '',
        employee_comments: '',
        development_plan: '',
        salary_adjustment: {
            recommended: false,
            current_salary: employee?.basic_salary || 0,
            proposed_salary: employee?.basic_salary || 0,
            adjustment_reason: ''
        },
        status: 'draft',
        next_review_due: format(addMonths(new Date(), 3), 'yyyy-MM-dd')
    });
    const { toast } = useToast();

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await PerformanceReview.create(review);
            toast({ title: "Success", description: "Performance review saved successfully." });
            onSave();
        } catch (error) {
            toast({ title: "Error", description: "Failed to save review.", variant: "destructive" });
        }
    };

    const updatePerformanceArea = (index, field, value) => {
        const updatedAreas = [...review.performance_areas];
        updatedAreas[index][field] = value;
        setReview({ ...review, performance_areas: updatedAreas });
    };

    const addArrayItem = (field, defaultItem) => {
        setReview({ ...review, [field]: [...review[field], defaultItem] });
    };

    const updateArrayItem = (field, index, value) => {
        const updated = [...review[field]];
        if (typeof value === 'string') {
            updated[index] = value;
        } else {
            updated[index] = { ...updated[index], ...value };
        }
        setReview({ ...review, [field]: updated });
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <Label>Review Period Start</Label>
                    <Input
                        type="date"
                        value={review.review_period_start}
                        onChange={e => setReview({ ...review, review_period_start: e.target.value })}
                    />
                </div>
                <div>
                    <Label>Review Period End</Label>
                    <Input
                        type="date"
                        value={review.review_period_end}
                        onChange={e => setReview({ ...review, review_period_end: e.target.value })}
                    />
                </div>
                <div>
                    <Label>Review Type</Label>
                    <Select value={review.review_type} onValueChange={value => setReview({ ...review, review_type: value })}>
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="probation">Probation Review</SelectItem>
                            <SelectItem value="quarterly">Quarterly Review</SelectItem>
                            <SelectItem value="annual">Annual Review</SelectItem>
                            <SelectItem value="project_based">Project-Based Review</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div>
                    <Label>Reviewer Name</Label>
                    <Input
                        value={review.reviewer_name}
                        onChange={e => setReview({ ...review, reviewer_name: e.target.value })}
                        required
                    />
                </div>
            </div>

            <Card className="neu-card">
                <CardHeader>
                    <CardTitle>Performance Areas</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {review.performance_areas.map((area, index) => (
                        <div key={index} className="neu-inset p-4 rounded-lg space-y-3">
                            <div className="flex items-center justify-between">
                                <h4 className="font-medium">{area.area_name}</h4>
                                <StarRating 
                                    rating={area.rating} 
                                    onRatingChange={rating => updatePerformanceArea(index, 'rating', rating)} 
                                />
                            </div>
                            <Textarea
                                placeholder="Comments..."
                                value={area.comments}
                                onChange={e => updatePerformanceArea(index, 'comments', e.target.value)}
                                className="h-20"
                            />
                        </div>
                    ))}
                </CardContent>
            </Card>

            <div className="grid grid-cols-2 gap-6">
                <Card className="neu-card">
                    <CardHeader>
                        <CardTitle>Achievements</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {review.achievements.map((achievement, index) => (
                            <Input
                                key={index}
                                value={achievement}
                                onChange={e => updateArrayItem('achievements', index, e.target.value)}
                                placeholder="Notable achievement..."
                            />
                        ))}
                        <Button type="button" variant="outline" onClick={() => addArrayItem('achievements', '')}>
                            Add Achievement
                        </Button>
                    </CardContent>
                </Card>

                <Card className="neu-card">
                    <CardHeader>
                        <CardTitle>Areas for Improvement</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {review.areas_for_improvement.map((area, index) => (
                            <Input
                                key={index}
                                value={area}
                                onChange={e => updateArrayItem('areas_for_improvement', index, e.target.value)}
                                placeholder="Area needing improvement..."
                            />
                        ))}
                        <Button type="button" variant="outline" onClick={() => addArrayItem('areas_for_improvement', '')}>
                            Add Area
                        </Button>
                    </CardContent>
                </Card>
            </div>

            <div>
                <Label>Manager Comments</Label>
                <Textarea
                    value={review.manager_comments}
                    onChange={e => setReview({ ...review, manager_comments: e.target.value })}
                    placeholder="Overall feedback and recommendations..."
                    className="h-32"
                />
            </div>

            <div>
                <Label>Overall Rating</Label>
                <div className="mt-2">
                    <StarRating 
                        rating={review.overall_rating} 
                        onRatingChange={rating => setReview({ ...review, overall_rating: rating })} 
                    />
                </div>
            </div>

            <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
                <Button type="submit">Save Review</Button>
            </div>
        </form>
    );
}