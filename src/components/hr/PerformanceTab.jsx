
import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Star, Target, TrendingUp, Calendar, Award, AlertCircle, Users } from 'lucide-react';
import { Employee } from '@/api/entities';
import { PerformanceReview } from '@/api/entities/PerformanceReview';
import { EmployeeGoal } from '@/api/entities/EmployeeGoal';
import { format, addMonths, isAfter, isBefore } from 'date-fns';
import PerformanceReviewForm from './PerformanceReviewForm';
import GoalForm from './GoalForm';

const performanceColors = {
    5: 'bg-green-500',
    4: 'bg-blue-500', 
    3: 'bg-yellow-500',
    2: 'bg-orange-500',
    1: 'bg-red-500'
};

const statusColors = {
    'completed': 'bg-green-100 text-green-800',
    'in_progress': 'bg-blue-100 text-blue-800',
    'overdue': 'bg-red-100 text-red-800',
    'not_started': 'bg-gray-100 text-gray-800'
};

export default function PerformanceTab() {
    const [employees, setEmployees] = useState([]);
    const [reviews, setReviews] = useState([]);
    const [goals, setGoals] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isReviewFormOpen, setIsReviewFormOpen] = useState(false);
    const [isGoalFormOpen, setIsGoalFormOpen] = useState(false);
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const { toast } = useToast();

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setIsLoading(true);
        try {
            const [empData, reviewData, goalData] = await Promise.all([
                Employee.filter({ is_active: true }),
                PerformanceReview.list('-created_date'),
                EmployeeGoal.list('-created_date')
            ]);
            setEmployees(empData || []);
            setReviews(reviewData || []);
            setGoals(goalData || []);
        } catch (error) {
            toast({ title: "Error", description: "Could not fetch performance data.", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    };

    const getEmployeeStats = (employeeId) => {
        const employeeReviews = reviews.filter(r => r.employee_id === employeeId);
        const employeeGoals = goals.filter(g => g.employee_id === employeeId);
        const lastReview = employeeReviews[0];
        const completedGoals = employeeGoals.filter(g => g.status === 'completed').length;
        const overDueGoals = employeeGoals.filter(g => g.status === 'overdue' || (g.status !== 'completed' && isAfter(new Date(), new Date(g.due_date)))).length;

        return {
            lastReview,
            totalGoals: employeeGoals.length,
            completedGoals,
            overDueGoals,
            nextReviewDue: lastReview ? new Date(lastReview.next_review_due) : null
        };
    };

    const handleStartReview = (employee) => {
        setSelectedEmployee(employee);
        setIsReviewFormOpen(true);
    };

    const handleSetGoal = (employee) => {
        setSelectedEmployee(employee);
        setIsGoalFormOpen(true);
    };

    const isReviewOverdue = (employee) => {
        const stats = getEmployeeStats(employee.id);
        if (!stats.nextReviewDue) return false;
        return isAfter(new Date(), stats.nextReviewDue);
    };

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card className="neu-card">
                    <CardContent className="p-6">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 neu-button rounded-2xl flex items-center justify-center">
                                <Users className="w-6 h-6 text-blue-600" />
                            </div>
                            <div>
                                <p className="text-sm text-neu-text-secondary">Total Employees</p>
                                <p className="text-2xl font-bold">{employees.length}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                
                <Card className="neu-card">
                    <CardContent className="p-6">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 neu-button rounded-2xl flex items-center justify-center">
                                <Award className="w-6 h-6 text-green-600" />
                            </div>
                            <div>
                                <p className="text-sm text-neu-text-secondary">Reviews This Month</p>
                                <p className="text-2xl font-bold">{reviews.filter(r => format(new Date(r.created_date), 'yyyy-MM') === format(new Date(), 'yyyy-MM')).length}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="neu-card">
                    <CardContent className="p-6">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 neu-button rounded-2xl flex items-center justify-center">
                                <Target className="w-6 h-6 text-purple-600" />
                            </div>
                            <div>
                                <p className="text-sm text-neu-text-secondary">Active Goals</p>
                                <p className="text-2xl font-bold">{goals.filter(g => g.status === 'in_progress').length}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="neu-card">
                    <CardContent className="p-6">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 neu-button rounded-2xl flex items-center justify-center">
                                <AlertCircle className="w-6 h-6 text-orange-600" />
                            </div>
                            <div>
                                <p className="text-sm text-neu-text-secondary">Overdue Reviews</p>
                                <p className="text-2xl font-bold">{employees.filter(emp => isReviewOverdue(emp)).length}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Tabs defaultValue="employees" className="w-full">
                <TabsList className="neu-inset p-1 rounded-2xl">
                    <TabsTrigger value="employees" className="data-[state=active]:neu-button rounded-xl">Employee Overview</TabsTrigger>
                    <TabsTrigger value="reviews" className="data-[state=active]:neu-button rounded-xl">Recent Reviews</TabsTrigger>
                    <TabsTrigger value="goals" className="data-[state=active]:neu-button rounded-xl">Goals & Objectives</TabsTrigger>
                </TabsList>

                <TabsContent value="employees" className="space-y-4">
                    <div className="grid gap-4">
                        {employees.map(employee => {
                            const stats = getEmployeeStats(employee.id);
                            const overdue = isReviewOverdue(employee);
                            return (
                                <Card key={employee.id} className={`neu-card ${overdue ? 'border-l-4 border-red-500' : ''}`}>
                                    <CardContent className="p-6">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 neu-inset rounded-full flex items-center justify-center">
                                                    <span className="font-bold text-neu-text-primary">
                                                        {employee.full_name?.charAt(0)}
                                                    </span>
                                                </div>
                                                <div>
                                                    <h3 className="font-semibold text-neu-text-primary">{employee.full_name}</h3>
                                                    <p className="text-sm text-neu-text-secondary">{employee.position}</p>
                                                    <div className="flex items-center gap-4 mt-2">
                                                        {stats.lastReview && (
                                                            <div className="flex items-center gap-2">
                                                                <div className={`w-3 h-3 rounded-full ${performanceColors[stats.lastReview.overall_rating]}`}></div>
                                                                <span className="text-sm">Rating: {stats.lastReview.overall_rating}/5</span>
                                                            </div>
                                                        )}
                                                        <span className="text-sm text-neu-text-secondary">
                                                            Goals: {stats.completedGoals}/{stats.totalGoals} completed
                                                        </span>
                                                        {stats.overDueGoals > 0 && (
                                                            <Badge className="bg-red-100 text-red-800 text-xs">
                                                                {stats.overDueGoals} overdue
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                {overdue && (
                                                    <Badge className="bg-red-100 text-red-800">Review Overdue</Badge>
                                                )}
                                                <Button 
                                                    variant="outline" 
                                                    size="sm" 
                                                    onClick={() => handleSetGoal(employee)}
                                                    className="neu-button"
                                                >
                                                    <Target className="w-4 h-4 mr-2" />
                                                    Set Goal
                                                </Button>
                                                <Button 
                                                    size="sm" 
                                                    onClick={() => handleStartReview(employee)}
                                                    className="neu-button-interactive"
                                                >
                                                    <Award className="w-4 h-4 mr-2" />
                                                    {overdue ? 'Conduct Review' : 'New Review'}
                                                </Button>
                                            </div>
                                        </div>
                                    </CardContent>
                                G</Card>
                            );
                        })}
                    </div>
                </TabsContent>

                <TabsContent value="reviews" className="space-y-4">
                    <div className="grid gap-4">
                        {reviews.slice(0, 10).map(review => (
                            <Card key={review.id} className="neu-card">
                                <CardContent className="p-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h3 className="font-semibold">{review.employee_name}</h3>
                                            <p className="text-sm text-neu-text-secondary">
                                                {format(new Date(review.review_period_start), 'MMM dd')} - {format(new Date(review.review_period_end), 'MMM dd, yyyy')}
                                            </p>
                                            <div className="flex items-center gap-2 mt-2">
                                                <div className={`w-4 h-4 rounded-full ${performanceColors[review.overall_rating]}`}></div>
                                                <span className="text-sm font-medium">Overall Rating: {review.overall_rating}/5</span>
                                                <Badge className={review.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>
                                                    {review.status}
                                                </Badge>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-sm text-neu-text-secondary">Reviewed by</p>
                                            <p className="font-medium">{review.reviewer_name}</p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </TabsContent>

                <TabsContent value="goals" className="space-y-4">
                    <div className="grid gap-4">
                        {goals.slice(0, 15).map(goal => (
                            <Card key={goal.id} className="neu-card">
                                <CardContent className="p-6">
                                    <div className="flex items-center justify-between">
                                        <div className="flex-1">
                                            <h3 className="font-semibold">{goal.goal_title}</h3>
                                            <p className="text-sm text-neu-text-secondary">{goal.employee_name}</p>
                                            <div className="flex items-center gap-4 mt-2">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-20 h-2 neu-inset rounded-full overflow-hidden">
                                                        <div 
                                                            className="h-full bg-green-500 transition-all duration-300"
                                                            style={{ width: `${goal.current_progress}%` }}
                                                        ></div>
                                                    </div>
                                                    <span className="text-sm">{goal.current_progress}%</span>
                                                </div>
                                                <Badge className={statusColors[goal.status]}>
                                                    {goal.status.replace('_', ' ')}
                                                </Badge>
                                                <span className="text-sm text-neu-text-secondary">
                                                    Due: {format(new Date(goal.due_date), 'MMM dd, yyyy')}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </TabsContent>
            </Tabs>

            <Dialog open={isReviewFormOpen} onOpenChange={setIsReviewFormOpen}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Performance Review - {selectedEmployee?.full_name}</DialogTitle>
                    </DialogHeader>
                    <PerformanceReviewForm
                        employee={selectedEmployee}
                        onSave={() => {
                            setIsReviewFormOpen(false);
                            fetchData();
                        }}
                        onCancel={() => setIsReviewFormOpen(false)}
                    />
                </DialogContent>
            </Dialog>

            <Dialog open={isGoalFormOpen} onOpenChange={setIsGoalFormOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Set Goal - {selectedEmployee?.full_name}</DialogTitle>
                    </DialogHeader>
                    <GoalForm
                        employee={selectedEmployee}
                        onSave={() => {
                            setIsGoalFormOpen(false);
                            fetchData();
                        }}
                        onCancel={() => setIsGoalFormOpen(false)}
                    />
                </DialogContent>
            </Dialog>
        </div>
    );
}
