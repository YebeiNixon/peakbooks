import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Users, CheckCircle2, XCircle, Clock, AlertTriangle, MessageSquare, FileText, DollarSign } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { User } from '@/api/entities';
import { Expense } from '@/api/entities';
import { Invoice } from '@/api/entities';
import { format } from 'date-fns';

const APPROVAL_RULES = {
  expense_over_1000: { threshold: 1000, type: 'expense', approvers: ['Director', 'Manager'] },
  expense_over_5000: { threshold: 5000, type: 'expense', approvers: ['Director'] },
  invoice_discount_over_10: { threshold: 10, type: 'invoice', approvers: ['Manager', 'Director'] },
  all_journal_entries: { threshold: 0, type: 'journal', approvers: ['Accountant', 'Director'] }
};

export default function TeamWorkflow() {
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [mySubmissions, setMySubmissions] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState(null);
  const [approvalNote, setApprovalNote] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    loadWorkflowData();
  }, []);

  const loadWorkflowData = async () => {
    setIsLoading(true);
    try {
      const user = await User.me();
      setCurrentUser(user);

      // Load expenses and invoices that need approval
      const expenses = await Expense.filter({ status: 'pending_approval' });
      const invoices = await Invoice.filter({ status: 'pending_approval' });

      // Filter items that need approval from current user
      const allItems = [
        ...expenses.map(e => ({ ...e, type: 'expense', title: `Expense: ${e.vendor_name}` })),
        ...invoices.map(i => ({ ...i, type: 'invoice', title: `Invoice: ${i.client_name}` }))
      ];

      const pending = allItems.filter(item => {
        const rule = getApprovalRule(item);
        return rule && rule.approvers.includes(user.app_role);
      });

      const submissions = allItems.filter(item => item.created_by === user.email);

      setPendingApprovals(pending);
      setMySubmissions(submissions);
    } catch (error) {
      console.error('Error loading workflow data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load workflow data',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getApprovalRule = (item) => {
    if (item.type === 'expense') {
      if (item.amount >= 5000) return APPROVAL_RULES.expense_over_5000;
      if (item.amount >= 1000) return APPROVAL_RULES.expense_over_1000;
    }
    if (item.type === 'invoice') {
      const discountPercent = ((item.subtotal - item.total_amount) / item.subtotal) * 100;
      if (discountPercent > 10) return APPROVAL_RULES.invoice_discount_over_10;
    }
    return null;
  };

  const handleApproval = async (item, action, note = '') => {
    try {
      const updateData = {
        status: action === 'approve' ? (item.type === 'expense' ? 'paid' : 'sent') : 'rejected',
        approval_note: note,
        approved_by: currentUser.email,
        approved_date: new Date().toISOString().split('T')[0]
      };

      if (item.type === 'expense') {
        await Expense.update(item.id, updateData);
      } else if (item.type === 'invoice') {
        await Invoice.update(item.id, updateData);
      }

      toast({
        title: action === 'approve' ? 'Approved' : 'Rejected',
        description: `${item.title} has been ${action === 'approve' ? 'approved' : 'rejected'}`,
      });

      loadWorkflowData(); // Refresh data
    } catch (error) {
      toast({
        title: 'Error',
        description: `Failed to ${action} item`,
        variant: 'destructive'
      });
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending_approval': return 'bg-yellow-100 text-yellow-800';
      case 'approved': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const ApprovalDialog = ({ item, onApprove, onReject }) => (
    <DialogContent className="max-w-2xl">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <FileText className="w-5 h-5" />
          Review: {item?.title}
        </DialogTitle>
      </DialogHeader>
      <div className="space-y-6">
        {item && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-500">Amount</label>
              <p className="text-lg font-semibold">
                KES {(item.amount || item.total_amount || 0).toLocaleString()}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Date</label>
              <p>{format(new Date(item.expense_date || item.invoice_date), 'MMM dd, yyyy')}</p>
            </div>
            <div className="col-span-2">
              <label className="text-sm font-medium text-gray-500">Description</label>
              <p>{item.description || item.notes || 'No description provided'}</p>
            </div>
          </div>
        )}

        <div>
          <label className="text-sm font-medium text-gray-700 mb-2 block">
            Approval Note (Optional)
          </label>
          <Textarea
            value={approvalNote}
            onChange={(e) => setApprovalNote(e.target.value)}
            placeholder="Add a note about your decision..."
            className="w-full"
          />
        </div>

        <div className="flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={() => onReject(item, 'reject', approvalNote)}
            className="px-6"
          >
            <XCircle className="w-4 h-4 mr-2" />
            Reject
          </Button>
          <Button
            onClick={() => onApprove(item, 'approve', approvalNote)}
            className="px-6 bg-green-600 hover:bg-green-700"
          >
            <CheckCircle2 className="w-4 h-4 mr-2" />
            Approve
          </Button>
        </div>
      </div>
    </DialogContent>
  );

  if (isLoading) {
    return (
      <Card className="neu-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Team Workflow
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-16 bg-gray-200 rounded"></div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="neu-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Team Workflow & Approvals
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="pending" className="w-full">
            <TabsList className="neu-inset p-1">
              <TabsTrigger value="pending" className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Pending Approvals ({pendingApprovals.length})
              </TabsTrigger>
              <TabsTrigger value="submissions" className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                My Submissions ({mySubmissions.length})
              </TabsTrigger>
              <TabsTrigger value="rules">
                <AlertTriangle className="w-4 h-4 mr-2" />
                Approval Rules
              </TabsTrigger>
            </TabsList>

            <TabsContent value="pending" className="mt-6">
              {pendingApprovals.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Submitted By</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingApprovals.map((item) => (
                      <TableRow key={`${item.type}-${item.id}`}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {item.type === 'expense' ? (
                              <DollarSign className="w-4 h-4 text-red-500" />
                            ) : (
                              <FileText className="w-4 h-4 text-blue-500" />
                            )}
                            <span className="font-medium">{item.title}</span>
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">
                          KES {(item.amount || item.total_amount || 0).toLocaleString()}
                        </TableCell>
                        <TableCell>{item.created_by}</TableCell>
                        <TableCell>
                          {format(new Date(item.expense_date || item.invoice_date), 'MMM dd')}
                        </TableCell>
                        <TableCell>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                size="sm"
                                onClick={() => {
                                  setSelectedItem(item);
                                  setApprovalNote('');
                                }}
                              >
                                Review
                              </Button>
                            </DialogTrigger>
                            <ApprovalDialog
                              item={selectedItem}
                              onApprove={handleApproval}
                              onReject={handleApproval}
                            />
                          </Dialog>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-12">
                  <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Pending Approvals</h3>
                  <p className="text-gray-500">All items have been reviewed!</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="submissions" className="mt-6">
              {mySubmissions.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mySubmissions.map((item) => (
                      <TableRow key={`${item.type}-${item.id}`}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {item.type === 'expense' ? (
                              <DollarSign className="w-4 h-4 text-red-500" />
                            ) : (
                              <FileText className="w-4 h-4 text-blue-500" />
                            )}
                            <span className="font-medium">{item.title}</span>
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">
                          KES {(item.amount || item.total_amount || 0).toLocaleString()}
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(item.status)}>
                            {item.status.replace('_', ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {format(new Date(item.expense_date || item.invoice_date), 'MMM dd')}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-12">
                  <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Submissions</h3>
                  <p className="text-gray-500">You haven't submitted any items for approval yet.</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="rules" className="mt-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold mb-4">Current Approval Rules</h3>
                {Object.entries(APPROVAL_RULES).map(([key, rule]) => (
                  <Card key={key} className="p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-medium capitalize">
                          {key.replace(/_/g, ' ')}
                        </h4>
                        <p className="text-sm text-gray-600 mt-1">
                          {rule.type === 'expense' ? 
                            `Expenses over KES ${rule.threshold.toLocaleString()}` :
                            rule.type === 'invoice' ? 
                              `Invoice discounts over ${rule.threshold}%` :
                              'All journal entries'
                          } require approval
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">Approvers:</p>
                        <div className="flex gap-1 mt-1">
                          {rule.approvers.map(role => (
                            <Badge key={role} variant="outline" className="text-xs">
                              {role}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}