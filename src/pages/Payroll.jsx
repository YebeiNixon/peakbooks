
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Users, Calculator, FileText, Plus, AlertCircle } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

// ITEM 7: Fix payroll blank page
import { Employee } from '@/api/entities';
import { PayrollRun } from '@/api/entities';
import { User } from '@/api/entities';
import { CompanyProfile } from '@/api/entities';

import EmployeeList from '../components/payroll/EmployeeList';
import EmployeeForm from '../components/payroll/EmployeeForm';
import PayrollProcessor from '../components/payroll/PayrollProcessor';
import PayrollRunList from '../components/payroll/PayrollRunList';

export default function PayrollPage() {
    const [data, setData] = useState({
        employees: [],
        payrollRuns: [],
        user: null,
        companyProfile: null
    });
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState('employees');
    const [showEmployeeForm, setShowEmployeeForm] = useState(false);
    const [editingEmployee, setEditingEmployee] = useState(null);
    const [showPayrollProcessor, setShowPayrollProcessor] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        loadPayrollData();
    }, []);

    const loadPayrollData = async () => {
        setIsLoading(true);
        setError(null);
        try {
            // Get current user
            const user = await User.me();
            if (!user?.email) {
                throw new Error('User authentication failed');
            }

            // Load employees and payroll runs for this user's company
            const userFilter = { created_by: user.email };
            
            const [employees, payrollRuns, profiles] = await Promise.all([
                Employee.filter(userFilter).catch(() => []),
                PayrollRun.filter(userFilter).catch(() => []),
                CompanyProfile.filter(userFilter).catch(() => [])
            ]);

            setData({
                employees: employees || [],
                payrollRuns: payrollRuns || [],
                user,
                companyProfile: profiles.length > 0 ? profiles[0] : null
            });

        } catch (err) {
            console.error('Error loading payroll data:', err);
            setError(err.message);
            toast({
                title: 'Error Loading Payroll Data',
                description: err.message,
                variant: 'destructive',
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleEmployeeCreate = () => {
        setEditingEmployee(null);
        setShowEmployeeForm(true);
    };

    const handleEmployeeEdit = (employee) => {
        setEditingEmployee(employee);
        setShowEmployeeForm(true);
    };

    const handleEmployeeFormClose = () => {
        setShowEmployeeForm(false);
        setEditingEmployee(null);
    };

    const handleEmployeeFormSuccess = () => {
        setShowEmployeeForm(false);
        setEditingEmployee(null);
        loadPayrollData();
        toast({
            title: "Success",
            description: editingEmployee ? "Employee updated successfully." : "Employee created successfully.",
        });
    };

    const handleStartPayrollRun = () => {
        if (data.employees.length === 0) {
            toast({
                title: "No Employees",
                description: "Please add employees before running payroll.",
                variant: "destructive"
            });
            return;
        }
        setShowPayrollProcessor(true);
    };

    const handlePayrollRunSuccess = () => {
        setShowPayrollProcessor(false);
        loadPayrollData();
        toast({
            title: "Success",
            description: "Payroll run completed successfully.",
        });
    };

    // ITEM 1: Format numbers with comma separators
    const formatCurrency = (amount) => {
        return (amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 });
    };

    if (error) {
        return (
            <div className="min-h-screen bg-neu-base flex items-center justify-center">
                <Card className="neu-card p-8 max-w-md">
                    <div className="text-center">
                        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                        <h2 className="text-xl font-bold text-neu-text-primary mb-2">Error Loading Payroll</h2>
                        <p className="text-neu-text-secondary mb-4">{error}</p>
                        <Button onClick={loadPayrollData} className="neu-button-interactive">
                            Try Again
                        </Button>
                    </div>
                </Card>
            </div>
        );
    }
    
    // FIXED: More robust Kenya detection
    const isKenya = data.companyProfile?.country_of_operation?.toLowerCase() === 'kenya' || 
                   data.companyProfile?.country?.toLowerCase() === 'kenya';

    return (
        <div className="min-h-screen bg-neu-base">
            <div className="p-4 sm:p-6 lg:p-8">
                <div className="max-w-screen-2xl mx-auto space-y-8">
                    {/* Header */}
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="neu-card p-8"
                    >
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                            <div className="flex items-center gap-4">
                                <div className="w-16 h-16 neu-button rounded-3xl flex items-center justify-center">
                                    <Users className="w-8 h-8 text-neu-accent" />
                                </div>
                                <div>
                                    <h1 className="text-4xl font-bold text-neu-text-primary">Payroll Management</h1>
                                    <p className="text-neu-text-secondary text-lg mt-2">
                                        Manage employees, process payroll, and generate payslips.
                                    </p>
                                </div>
                            </div>
                            
                            <div className="flex gap-3">
                                <Button
                                    onClick={handleEmployeeCreate}
                                    className="neu-button-interactive px-6 py-3 rounded-2xl font-medium"
                                >
                                    <Plus className="w-4 h-4 mr-2" />
                                    Add Employee
                                </Button>
                                <Button
                                    onClick={handleStartPayrollRun}
                                    className="neu-button-interactive px-6 py-3 rounded-2xl font-medium bg-green-600 hover:bg-green-700"
                                    disabled={data.employees.length === 0}
                                    title={data.employees.length === 0 ? "Add employees to run payroll." : "Run new payroll"}
                                >
                                    <Calculator className="w-4 h-4 mr-2" />
                                    Run Payroll
                                </Button>
                            </div>
                        </div>

                        {/* Quick Stats */}
                        {!isLoading && (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
                                <div className="neu-inset rounded-2xl p-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-neu-text-secondary text-sm">Total Employees</p>
                                            <p className="text-2xl font-bold text-neu-text-primary">{data.employees.length}</p>
                                        </div>
                                        <Users className="w-8 h-8 text-neu-accent" />
                                    </div>
                                </div>
                                <div className="neu-inset rounded-2xl p-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-neu-text-secondary text-sm">Active Employees</p>
                                            <p className="text-2xl font-bold text-neu-text-primary">
                                                {data.employees.filter(emp => emp.is_active !== false).length}
                                            </p>
                                        </div>
                                        <Users className="w-8 h-8 text-green-500" />
                                    </div>
                                </div>
                                <div className="neu-inset rounded-2xl p-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-neu-text-secondary text-sm">Payroll Runs</p>
                                            <p className="text-2xl font-bold text-neu-text-primary">{data.payrollRuns.length}</p>
                                        </div>
                                        <FileText className="w-8 h-8 text-neu-accent" />
                                    </div>
                                </div>
                            </div>
                        )}
                         {/* REMOVED: The Kenya warning alert since payroll should work for Kenya */}
                    </motion.div>

                    {/* Main Content */}
                    <div className="neu-card p-2">
                        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                            <TabsList className="grid w-full grid-cols-2 neu-inset rounded-2xl p-2">
                                <TabsTrigger 
                                    value="employees" 
                                    className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all"
                                >
                                    <Users className="w-4 h-4 mr-2"/>
                                    Employees
                                </TabsTrigger>
                                <TabsTrigger 
                                    value="payroll-runs" 
                                    className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all"
                                >
                                    <FileText className="w-4 h-4 mr-2"/>
                                    Payroll History
                                </TabsTrigger>
                            </TabsList>
                            
                            <div className="mt-6">
                                <TabsContent value="employees">
                                    {isLoading ? (
                                        <div className="space-y-4">
                                            {Array(5).fill(0).map((_, i) => (
                                                <Skeleton key={i} className="h-16 w-full" />
                                            ))}
                                        </div>
                                    ) : (
                                        <EmployeeList 
                                            employees={data.employees}
                                            onEdit={handleEmployeeEdit}
                                            onRefresh={loadPayrollData}
                                        />
                                    )}
                                </TabsContent>
                                
                                <TabsContent value="payroll-runs">
                                    {isLoading ? (
                                        <div className="space-y-4">
                                            {Array(3).fill(0).map((_, i) => (
                                                <Skeleton key={i} className="h-24 w-full" />
                                            ))}
                                        </div>
                                    ) : (
                                        <PayrollRunList 
                                            payrollRuns={data.payrollRuns}
                                            employees={data.employees}
                                            onRefresh={loadPayrollData}
                                        />
                                    )}
                                </TabsContent>
                            </div>
                        </Tabs>
                    </div>
                </div>
            </div>

            {/* Employee Form Modal */}
            {showEmployeeForm && (
                <EmployeeForm
                    employee={editingEmployee}
                    isOpen={showEmployeeForm}
                    onClose={handleEmployeeFormClose}
                    onSuccess={handleEmployeeFormSuccess}
                />
            )}

            {/* Payroll Processor Modal */}
            {showPayrollProcessor && (
                <PayrollProcessor
                    employees={data.employees.filter(emp => emp.is_active !== false)}
                    isOpen={showPayrollProcessor}
                    onClose={() => setShowPayrollProcessor(false)}
                    onSuccess={handlePayrollRunSuccess}
                />
            )}
        </div>
    );
}
