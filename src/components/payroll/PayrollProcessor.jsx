
import React, { useState, useEffect, useCallback } from 'react';
import { PayrollRun } from '@/api/entities';
import { Employee } from '@/api/entities';
import { User } from '@/api/entities';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from '@/components/ui/use-toast';
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { Calculator, Users, DollarSign, FileText } from 'lucide-react';

// Kenya tax brackets and rates for 2024
const TAX_BRACKETS = [
    { min: 0, max: 24000, rate: 0.10 },
    { min: 24001, max: 32333, rate: 0.25 },
    { min: 32334, max: 500000, rate: 0.30 },
    { min: 500001, max: 800000, rate: 0.325 },
    { min: 800001, max: Infinity, rate: 0.35 }
];

const PERSONAL_RELIEF = 2400; // Monthly personal relief
const NSSF_RATE = 0.06; // 6% of basic salary
const NHIF_RATES = [
    { min: 0, max: 5999, amount: 150 },
    { min: 6000, max: 7999, amount: 300 },
    { min: 8000, max: 11999, amount: 400 },
    { min: 12000, max: 14999, amount: 500 },
    { min: 15000, max: 19999, amount: 600 },
    { min: 20000, max: 24999, amount: 750 },
    { min: 25000, max: 29999, amount: 850 },
    { min: 30000, max: 34999, amount: 900 },
    { min: 35000, max: 39999, amount: 950 },
    { min: 40000, max: 44999, amount: 1000 },
    { min: 45000, max: 49999, amount: 1100 },
    { min: 50000, max: 59999, amount: 1200 },
    { min: 60000, max: 69999, amount: 1300 },
    { min: 70000, max: 79999, amount: 1400 },
    { min: 80000, max: 89999, amount: 1500 },
    { min: 90000, max: 99999, amount: 1600 },
    { min: 100000, max: Infinity, amount: 1700 }
];

const HOUSING_LEVY_RATE = 0.015; // 1.5% of basic salary

export default function PayrollProcessor({ employees = [], onPayrollComplete }) {
    const [payrollData, setPayrollData] = useState({
        payroll_period: '',
        start_date: '',
        end_date: '',
        payslips: []
    });
    const [isProcessing, setIsProcessing] = useState(false);
    const [showPreview, setShowPreview] = useState(false);
    const [calculatedPayslips, setCalculatedPayslips] = useState([]);
    
    // NEW: Month and year selection states
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    
    const { toast } = useToast();

    const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const currentYear = new Date().getFullYear();
    const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i); // Current year, 2 years before, 2 years after

    // Function to update payroll period based on selected month/year - wrapped in useCallback
    const updatePayrollPeriod = useCallback(() => {
        const startDate = new Date(selectedYear, selectedMonth, 1);
        const endDate = new Date(selectedYear, selectedMonth + 1, 0);
        
        setPayrollData(prev => ({
            ...prev,
            payroll_period: `${months[selectedMonth]} ${selectedYear}`,
            start_date: startDate.toISOString().split('T')[0],
            end_date: endDate.toISOString().split('T')[0]
        }));
    }, [selectedMonth, selectedYear, months]); // Added 'months' as a dependency

    useEffect(() => {
        // Update payroll data when month/year changes or on initial load
        updatePayrollPeriod();
    }, [selectedMonth, selectedYear, updatePayrollPeriod]); // Added updatePayrollPeriod to dependencies

    const calculatePAYE = (taxablePay) => {
        let tax = 0;
        let remainingPay = taxablePay;

        for (const bracket of TAX_BRACKETS) {
            if (remainingPay <= 0) break;

            // Calculate taxable amount within the current bracket
            // Ensure minimum value for bracket.min is 0 to avoid negative ranges
            const bracketMinAdjusted = Math.max(0, bracket.min - 1); 
            const taxableAtBracket = Math.min(remainingPay, bracket.max - bracketMinAdjusted);
            
            if (taxableAtBracket > 0) { // Only add tax if there's a positive amount in the bracket
                tax += taxableAtBracket * bracket.rate;
                remainingPay -= taxableAtBracket;
            }
        }

        return Math.max(0, tax - PERSONAL_RELIEF);
    };

    const calculateNSSF = (basicSalary) => {
        const maxNSSF = 2160; // Maximum NSSF contribution per month
        return Math.min(basicSalary * NSSF_RATE, maxNSSF);
    };

    const calculateNHIF = (grossPay) => {
        const bracket = NHIF_RATES.find(rate => grossPay >= rate.min && grossPay <= rate.max);
        return bracket ? bracket.amount : 1700; // Default to highest rate
    };

    const calculateHousingLevy = (basicSalary) => {
        return basicSalary * HOUSING_LEVY_RATE;
    };

    const calculatePayslip = (employee) => {
        const basicSalary = parseFloat(employee.basic_salary) || 0;
        const allowances = employee.allowances || {};
        
        const totalAllowances = Object.values(allowances).reduce((sum, allowance) => 
            sum + (parseFloat(allowance) || 0), 0);
        
        const grossPay = basicSalary + totalAllowances;
        
        // Calculate deductions
        const nssf = calculateNSSF(basicSalary);
        const nhif = calculateNHIF(grossPay);
        const housingLevy = calculateHousingLevy(basicSalary);
        
        // Taxable pay = Gross pay - NSSF - NHIF - Housing Levy
        const taxablePay = Math.max(0, grossPay - nssf - nhif - housingLevy);
        const payeTax = calculatePAYE(taxablePay);
        
        const totalDeductions = payeTax + nssf + nhif + housingLevy;
        const netPay = Math.max(0, grossPay - totalDeductions);

        return {
            employee_id: employee.id,
            employee_name: employee.full_name,
            employee_number: employee.employee_id,
            national_id: employee.national_id,
            kra_pin: employee.kra_pin,
            bank_account: employee.bank_details?.account_number || '',
            basic_salary: basicSalary,
            allowances: {
                house_allowance: parseFloat(allowances.house_allowance) || 0,
                transport_allowance: parseFloat(allowances.transport_allowance) || 0,
                medical_allowance: parseFloat(allowances.medical_allowance) || 0,
                lunch_allowance: parseFloat(allowances.lunch_allowance) || 0,
                other_allowances: parseFloat(allowances.other_allowances) || 0,
                total_allowances: totalAllowances
            },
            gross_pay: grossPay,
            taxable_pay: taxablePay,
            deductions: {
                paye_tax: payeTax,
                nssf: nssf,
                nhif: nhif,
                housing_levy: housingLevy,
                loan_deductions: 0,
                other_deductions: 0,
                total_deductions: totalDeductions
            },
            personal_relief: PERSONAL_RELIEF,
            net_pay: netPay,
            days_worked: 30, // Default full month
            overtime_hours: 0,
            overtime_pay: 0
        };
    };

    const handleCalculatePayroll = () => {
        // Updated check for period selection
        if (selectedMonth === null || selectedYear === null) {
            toast({
                title: 'Missing Information',
                description: 'Please select a month and a year for the payroll period.',
                variant: 'destructive'
            });
            return;
        }

        if (employees.length === 0) {
            toast({
                title: 'No Employees',
                description: 'No active employees found to process payroll.',
                variant: 'destructive'
            });
            return;
        }

        const activeEmployees = employees.filter(emp => emp.is_active);
        const payslips = activeEmployees.map(calculatePayslip);
        
        const totalGrossPay = payslips.reduce((sum, payslip) => sum + payslip.gross_pay, 0);
        const totalDeductions = payslips.reduce((sum, payslip) => sum + payslip.deductions.total_deductions, 0);
        const totalNetPay = payslips.reduce((sum, payslip) => sum + payslip.net_pay, 0);

        const completePayrollData = {
            ...payrollData,
            payslips,
            total_gross_pay: totalGrossPay,
            total_deductions: totalDeductions,
            total_net_pay: totalNetPay,
            status: 'draft'
        };

        setCalculatedPayslips(payslips);
        setPayrollData(completePayrollData);
        setShowPreview(true);
    };

    const handleSavePayroll = async () => {
        setIsProcessing(true);
        try {
            const user = await User.me();
            
            // CRITICAL FIX: Include company_id in the payroll data
            const savedPayroll = await PayrollRun.create({
                ...payrollData,
                company_id: user.company_id, // Add the required company_id field
                approved_by: user.full_name,
                approved_date: new Date().toISOString().split('T')[0]
            });

            toast({
                title: 'Payroll Saved',
                description: `Payroll for ${payrollData.payroll_period} has been saved successfully.`
            });

            setShowPreview(false);
            onPayrollComplete?.(savedPayroll);
        } catch (error) {
            console.error('Error saving payroll:', error);
            toast({
                title: 'Error',
                description: 'Failed to save payroll. Please try again.',
                variant: 'destructive'
            });
        }
        setIsProcessing(false);
    };

    const formatCurrency = (amount) => {
        return `KES ${amount.toLocaleString('en-KE', { 
            minimumFractionDigits: 2, 
            maximumFractionDigits: 2 
        })}`;
    };

    return (
        <div className="space-y-6">
            {/* Payroll Setup */}
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle className="text-xl font-bold text-neu-text-primary flex items-center gap-2">
                        <Calculator className="w-6 h-6" />
                        Payroll Setup
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid md:grid-cols-2 gap-4"> {/* Changed to 2 columns for month/year */}
                        <div>
                            <Label htmlFor="month">Select Month</Label>
                            <Select 
                                value={selectedMonth.toString()} 
                                onValueChange={(value) => setSelectedMonth(parseInt(value))}
                            >
                                <SelectTrigger className="neu-inset border-0">
                                    <SelectValue placeholder="Select month" />
                                </SelectTrigger>
                                <SelectContent>
                                    {months.map((month, index) => (
                                        <SelectItem key={index} value={index.toString()}>
                                            {month}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label htmlFor="year">Select Year</Label>
                            <Select 
                                value={selectedYear.toString()} 
                                onValueChange={(value) => setSelectedYear(parseInt(value))}
                            >
                                <SelectTrigger className="neu-inset border-0">
                                    <SelectValue placeholder="Select year" />
                                </SelectTrigger>
                                <SelectContent>
                                    {years.map((year) => (
                                        <SelectItem key={year} value={year.toString()}>
                                            {year}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="flex justify-between items-center mt-6">
                        <div className="text-sm text-neu-text-secondary">
                            <span className="flex items-center gap-2">
                                <Users className="w-4 h-4" />
                                {employees.filter(emp => emp.is_active).length} active employees
                            </span>
                        </div>
                        <Button 
                            onClick={handleCalculatePayroll}
                            className="neu-button-interactive"
                            disabled={employees.length === 0}
                        >
                            <Calculator className="w-4 h-4 mr-2" />
                            Calculate Payroll
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Payroll Preview Dialog */}
            <Dialog open={showPreview} onOpenChange={setShowPreview}>
                <DialogContent className="max-w-7xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-bold">
                            Payroll Preview - {payrollData.payroll_period}
                        </DialogTitle>
                    </DialogHeader>
                    
                    <div className="space-y-6">
                        {/* Summary Cards */}
                        <div className="grid md:grid-cols-3 gap-4">
                            <Card className="neu-card">
                                <CardContent className="p-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 neu-button rounded-xl flex items-center justify-center">
                                            <DollarSign className="w-5 h-5 text-green-600" />
                                        </div>
                                        <div>
                                            <p className="text-sm text-neu-text-secondary">Total Gross Pay</p>
                                            <p className="text-lg font-bold text-neu-text-primary">
                                                {formatCurrency(payrollData.total_gross_pay || 0)}
                                            </p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="neu-card">
                                <CardContent className="p-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 neu-button rounded-xl flex items-center justify-center">
                                            <FileText className="w-5 h-5 text-red-600" />
                                        </div>
                                        <div>
                                            <p className="text-sm text-neu-text-secondary">Total Deductions</p>
                                            <p className="text-lg font-bold text-neu-text-primary">
                                                {formatCurrency(payrollData.total_deductions || 0)}
                                            </p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="neu-card">
                                <CardContent className="p-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 neu-button rounded-xl flex items-center justify-center">
                                            <Users className="w-5 h-5 text-blue-600" />
                                        </div>
                                        <div>
                                            <p className="text-sm text-neu-text-secondary">Net Payroll</p>
                                            <p className="text-lg font-bold text-neu-text-primary">
                                                {formatCurrency(payrollData.total_net_pay || 0)}
                                            </p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Payslips Table */}
                        <Card className="neu-card">
                            <CardHeader>
                                <CardTitle>Individual Payslips</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="neu-inset rounded-xl overflow-x-auto">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Employee</TableHead>
                                                <TableHead>Basic Salary</TableHead>
                                                <TableHead>Allowances</TableHead>
                                                <TableHead>Gross Pay</TableHead>
                                                <TableHead>PAYE Tax</TableHead>
                                                <TableHead>NSSF</TableHead>
                                                <TableHead>NHIF</TableHead>
                                                <TableHead>Housing Levy</TableHead>
                                                <TableHead>Net Pay</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {calculatedPayslips.map((payslip, index) => (
                                                <TableRow key={index}>
                                                    <TableCell>
                                                        <div>
                                                            <p className="font-medium">{payslip.employee_name}</p>
                                                            <p className="text-xs text-neu-text-secondary">{payslip.employee_number}</p>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>{formatCurrency(payslip.basic_salary)}</TableCell>
                                                    <TableCell>{formatCurrency(payslip.allowances.total_allowances)}</TableCell>
                                                    <TableCell className="font-medium">{formatCurrency(payslip.gross_pay)}</TableCell>
                                                    <TableCell>{formatCurrency(payslip.deductions.paye_tax)}</TableCell>
                                                    <TableCell>{formatCurrency(payslip.deductions.nssf)}</TableCell>
                                                    <TableCell>{formatCurrency(payslip.deductions.nhif)}</TableCell>
                                                    <TableCell>{formatCurrency(payslip.deductions.housing_levy)}</TableCell>
                                                    <TableCell className="font-bold text-green-600">
                                                        {formatCurrency(payslip.net_pay)}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Action Buttons */}
                        <div className="flex justify-end gap-4">
                            <Button variant="outline" onClick={() => setShowPreview(false)} className="neu-button">
                                Cancel
                            </Button>
                            <Button 
                                onClick={handleSavePayroll} 
                                disabled={isProcessing}
                                className="neu-button-interactive"
                            >
                                {isProcessing ? 'Saving...' : 'Save Payroll'}
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
