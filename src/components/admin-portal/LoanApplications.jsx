
import React, { useState, useEffect } from 'react';
import { LoanApplication } from '@/api/entities';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { User } from '@/api/entities';
import { useToast } from '@/components/ui/use-toast';
import { Loader2 } from 'lucide-react';

export default function LoanApplications() {
    const [applications, setApplications] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedApp, setSelectedApp] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [decision, setDecision] = useState('');
    const [reason, setReason] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        loadApplications();
    }, []);

    const loadApplications = async () => {
        setIsLoading(true);
        const apps = await LoanApplication.list('-created_date');
        setApplications(apps);
        setIsLoading(false);
    };

    const handleOpenModal = (app, dec) => {
        setSelectedApp(app);
        setDecision(dec);
        setReason('');
        setIsModalOpen(true);
    };

    const handleDecision = async () => {
        if (!reason) {
            toast({ title: "Reason Required", description: "Please provide a reason for your decision.", variant: "destructive" });
            return;
        }
        setIsProcessing(true);
        try {
            const admin = await User.me();
            await LoanApplication.update(selectedApp.id, {
                status: decision,
                decision_reason: reason,
                reviewed_by: admin.full_name,
            });
            toast({ title: "Success", description: `Application has been ${decision}.` });
            loadApplications();
            setIsModalOpen(false);
        } catch (error) {
            toast({ title: "Error", description: "Could not process decision.", variant: "destructive" });
        } finally {
            setIsProcessing(false);
        }
    };

    const statusColors = {
        pending: 'bg-yellow-100 text-yellow-800',
        approved: 'bg-green-100 text-green-800',
        declined: 'bg-red-100 text-red-800',
        disbursed: 'bg-blue-100 text-blue-800'
    };

    if (isLoading) return <div className="flex justify-center items-center h-64"><Loader2 className="w-8 h-8 animate-spin text-neu-accent"/></div>;

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle>PeakCapital Loan Applications</CardTitle>
                <CardDescription>Review and process loan applications from PeakBooks users.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Applicant</TableHead>
                            <TableHead>Amount (KES)</TableHead>
                            <TableHead>Term</TableHead>
                            <TableHead>Purpose</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {applications.map(app => (
                            <TableRow key={app.id}>
                                <TableCell>
                                    <div>{app.applicant_name}</div>
                                    <div className="text-xs text-neu-text-secondary">{app.company_name}</div>
                                </TableCell>
                                <TableCell>{app.loan_amount?.toLocaleString()}</TableCell>
                                <TableCell>{app.repayment_term_months} months</TableCell>
                                <TableCell className="capitalize">{app.loan_purpose?.replace('_', ' ')}</TableCell>
                                <TableCell><Badge className={statusColors[app.status]}>{app.status}</Badge></TableCell>
                                <TableCell>
                                    {app.status === 'pending' && (
                                        <div className="flex gap-2">
                                            <Button size="sm" variant="success" onClick={() => handleOpenModal(app, 'approved')}>Approve</Button>
                                            <Button size="sm" variant="destructive" onClick={() => handleOpenModal(app, 'declined')}>Decline</Button>
                                        </div>
                                    )}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>

                <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                    <DialogContent className="neu-card">
                        <DialogHeader>
                            <DialogTitle>Confirm Loan Decision</DialogTitle>
                            <DialogDescription>
                                You are about to <span className={`font-bold ${decision === 'approved' ? 'text-green-600' : 'text-red-600'}`}>{decision}</span> the loan for {selectedApp?.applicant_name}.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-2">
                            <Label htmlFor="reason">Reason for Decision</Label>
                            <Textarea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g., Strong cash flow, incomplete documentation..." />
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                            <Button onClick={handleDecision} disabled={isProcessing}>
                                {isProcessing && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                                Confirm {decision}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </CardContent>
        </Card>
    );
}
