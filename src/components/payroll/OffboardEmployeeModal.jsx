import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/components/ui/use-toast';
import { Employee } from '@/api/entities'; // Correctly import the Employee entity
import { PowerOff, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

export default function OffboardEmployeeModal({ employee, open, onOpenChange, onComplete }) {
  const [terminationReason, setTerminationReason] = useState('');
  const [terminationDate, setTerminationDate] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (employee) {
      setTerminationDate(format(new Date(), 'yyyy-MM-dd'));
      setTerminationReason('');
    }
  }, [employee]);

  const handleConfirmOffboard = async () => {
    if (!terminationReason || !terminationDate) {
      toast({
        title: 'Missing Information',
        description: 'Please select a termination reason and date.',
        variant: 'destructive',
      });
      return;
    }

    setIsProcessing(true);
    try {
      // Use the Employee entity SDK directly to update the employee record
      await Employee.update(employee.id, {
        is_active: false,
        termination_date: terminationDate,
        termination_reason: terminationReason,
      });

      toast({
        title: 'Employee Offboarded',
        description: `${employee.full_name} has been marked as inactive.`,
      });

      onComplete(); // Refresh the employee list
    } catch (error) {
      console.error('Error offboarding employee:', error);
      toast({
        title: 'Error',
        description: 'Failed to offboard employee. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
    }
  };
  
  // When the dialog is closed, ensure state is reset.
  const handleOpenChange = (isOpen) => {
    if (!isOpen) {
      setTerminationReason('');
      setTerminationDate('');
      setIsProcessing(false);
    }
    onOpenChange(isOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PowerOff className="w-5 h-5 text-orange-600" />
            Offboard Employee
          </DialogTitle>
          <DialogDescription>
            Confirm termination details for <strong>{employee?.full_name}</strong>. This will mark them as inactive.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="termination-reason" className="text-right">
              Reason
            </Label>
            <Select
              value={terminationReason}
              onValueChange={setTerminationReason}
            >
              <SelectTrigger id="termination-reason" className="col-span-3">
                <SelectValue placeholder="Select a reason" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="resigned">Resigned</SelectItem>
                <SelectItem value="terminated">Terminated</SelectItem>
                <SelectItem value="dismissed">Dismissed</SelectItem>
                <SelectItem value="contract_ended">Contract Ended</SelectItem>
                <SelectItem value="deceased">Deceased</_SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="termination-date" className="text-right">
              Date
            </Label>
            <Input
              id="termination-date"
              type="date"
              value={terminationDate}
              onChange={(e) => setTerminationDate(e.target.value)}
              className="col-span-3"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirmOffboard}
            disabled={isProcessing || !terminationReason || !terminationDate}
            className="bg-orange-600 hover:bg-orange-700"
          >
            {isProcessing ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <PowerOff className="mr-2 h-4 w-4" />
            )}
            Confirm Offboarding
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}