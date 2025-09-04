import React, { useState } from "react";
import { PayrollRun } from '@/api/entities';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { format } from "date-fns";
import { CheckCircle, Eye, Calendar, Plus } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

import PayrollProcessor from './PayrollProcessor';
import PayslipView from './PayslipView';

const statusColors = {
  draft: "bg-gray-100 text-gray-800 border-gray-200",
  approved: "bg-green-100 text-green-800 border-green-200",
  paid: "bg-blue-100 text-blue-800 border-blue-200"
};

export default function PayrollRunList({ payrollRuns, employees, isLoading, onRefresh }) {
  const [showPayrollProcessor, setShowPayrollProcessor] = useState(false);
  const [selectedPayrollRun, setSelectedPayrollRun] = useState(null);
  const [showPayslipView, setShowPayslipView] = useState(false);
  const { toast } = useToast();

  const handleApprove = async (payrollRun) => {
    try {
      await PayrollRun.update(payrollRun.id, {
        status: 'approved',
        approved_date: new Date().toISOString().split('T')[0]
      });
      toast({
        title: "Payroll Approved",
        description: `Payroll for ${payrollRun.payroll_period} has been approved.`
      });
      onRefresh();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to approve payroll.",
        variant: "destructive"
      });
    }
  };

  const handleViewPayslip = (payrollRun) => {
    setSelectedPayrollRun(payrollRun);
    setShowPayslipView(true);
  };

  const handleProcessorClose = () => {
    setShowPayrollProcessor(false);
    onRefresh();
  };

  return (
    <>
      <Card className="neu-card">
        <CardHeader className="pb-4 flex flex-row items-center justify-between">
          <CardTitle className="text-xl font-bold text-neu-text-primary flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Payroll Runs ({payrollRuns.length})
          </CardTitle>
          <Dialog open={showPayrollProcessor} onOpenChange={setShowPayrollProcessor}>
            <DialogTrigger asChild>
              <Button className="neu-button-interactive">
                <Plus className="w-4 h-4 mr-2" />
                Run Payroll
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Process Payroll</DialogTitle>
              </DialogHeader>
              <PayrollProcessor
                employees={employees}
                onClose={handleProcessorClose}
              />
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array(5).fill(0).map((_, i) => (
                <div key={i} className="flex items-center space-x-4">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-6 w-20 rounded-full" />
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-8 w-24" />
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead>Period</TableHead>
                    <TableHead>Employees</TableHead>
                    <TableHead>Total Gross</TableHead>
                    <TableHead>Total Net</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payrollRuns.length > 0 ? payrollRuns.map((payrollRun) => (
                    <TableRow key={payrollRun.id} className="hover:bg-slate-50">
                      <TableCell>
                        <div>
                          <p className="font-medium text-slate-800">{payrollRun.payroll_period}</p>
                          <p className="text-sm text-slate-600">
                            {format(new Date(payrollRun.start_date), 'dd MMM')} - {format(new Date(payrollRun.end_date), 'dd MMM yyyy')}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">
                        {payrollRun.payslips?.length || 0} employees
                      </TableCell>
                      <TableCell className="font-medium text-slate-800">
                        KES {payrollRun.total_gross_pay?.toLocaleString()}
                      </TableCell>
                      <TableCell className="font-medium text-green-600">
                        KES {payrollRun.total_net_pay?.toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant="secondary"
                          className={`${statusColors[payrollRun.status]} border font-medium capitalize`}
                        >
                          {payrollRun.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          {payrollRun.status === 'draft' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleApprove(payrollRun)}
                              className="text-green-600 hover:text-green-700"
                            >
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Approve
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewPayslip(payrollRun)}
                            className="text-blue-600 hover:text-blue-700"
                          >
                            <Eye className="w-4 h-4 mr-1" />
                            View
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )) : (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-slate-500">
                        No payroll runs found. Run your first payroll to get started.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={showPayslipView} onOpenChange={setShowPayslipView}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Payslips - {selectedPayrollRun?.payroll_period}</DialogTitle>
          </DialogHeader>
          {selectedPayrollRun && (
            <PayslipView payrollRun={selectedPayrollRun} />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}