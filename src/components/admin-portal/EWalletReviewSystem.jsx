import React, { useState, useEffect, useCallback } from 'react';
import { EWalletActivationRequest } from '@/api/entities';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/use-toast';
import { CheckCircle, XCircle, Eye, FileText, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

export default function EWalletReviewSystem() {
    const [requests, setRequests] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [reviewingRequest, setReviewingRequest] = useState(null);
    const [reviewNotes, setReviewNotes] = useState('');
    const { toast } = useToast();

    const loadRequests = useCallback(async () => {
        setIsLoading(true);
        try {
            const allRequests = await EWalletActivationRequest.list('-created_date');
            setRequests(allRequests || []);
        } catch (error) {
            console.error('Error loading eWallet requests:', error);
            toast({
                title: 'Error',
                description: 'Failed to load eWallet activation requests.',
                variant: 'destructive'
            });
        }
        setIsLoading(false);
    }, [toast]);

    useEffect(() => {
        loadRequests();
    }, [loadRequests]);

    const handleReview = async (request, decision) => {
        try {
            const updateData = {
                ...request,
                status: decision,
                reviewed_by: 'admin', // This should be the current admin's email
                review_date: new Date().toISOString(),
                admin_notes: reviewNotes
            };

            if (decision === 'rejected') {
                updateData.rejection_reason = reviewNotes;
            }

            await EWalletActivationRequest.update(request.id, updateData);
            
            toast({
                title: `Request ${decision}`,
                description: `eWallet activation request has been ${decision}.`
            });
            
            setReviewingRequest(null);
            setReviewNotes('');
            loadRequests();
        } catch (error) {
            console.error('Error reviewing request:', error);
            toast({
                title: 'Review Failed',
                description: `Could not ${decision} request: ${error.message}`,
                variant: 'destructive'
            });
        }
    };

    const statusColors = {
        submitted: 'bg-blue-600 text-white',
        under_review: 'bg-yellow-600 text-black',
        approved: 'bg-green-600 text-white',
        rejected: 'bg-red-600 text-white'
    };

    const pendingRequests = requests.filter(r => r.status === 'submitted' || r.status === 'under_review');
    const reviewedRequests = requests.filter(r => r.status === 'approved' || r.status === 'rejected');

    if (isLoading) {
        return (
            <Card className="neu-card">
                <CardContent className="flex items-center justify-center p-8">
                    <Loader2 className="w-8 h-8 animate-spin text-neu-accent" />
                    <span className="ml-2 text-neu-text-primary">Loading eWallet requests...</span>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-6">
            {/* Pending Reviews */}
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle className="text-neu-text-primary">
                        Pending eWallet Activations ({pendingRequests.length})
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {pendingRequests.length > 0 ? (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Company</TableHead>
                                    <TableHead>Business Type</TableHead>
                                    <TableHead>Submitted</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {pendingRequests.map(request => (
                                    <TableRow key={request.id}>
                                        <TableCell>
                                            <div>
                                                <p className="font-medium">{request.company_name}</p>
                                                <p className="text-sm text-neu-text-secondary">{request.user_email}</p>
                                            </div>
                                        </TableCell>
                                        <TableCell className="capitalize">
                                            {request.business_type?.replace('_', ' ')}
                                        </TableCell>
                                        <TableCell>
                                            {format(new Date(request.created_date), 'MMM dd, yyyy')}
                                        </TableCell>
                                        <TableCell>
                                            <Badge className={statusColors[request.status]}>
                                                {request.status.replace('_', ' ')}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex items-center gap-2 justify-end">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => setReviewingRequest(request)}
                                                    className="neu-button"
                                                >
                                                    <Eye className="w-3 h-3 mr-1" />
                                                    Review
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    ) : (
                        <p className="text-center py-8 text-neu-text-secondary">No pending eWallet activation requests.</p>
                    )}
                </CardContent>
            </Card>

            {/* Review Modal */}
            {reviewingRequest && (
                <Card className="neu-card">
                    <CardHeader>
                        <CardTitle>Review eWallet Activation Request</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="font-medium">Company: {reviewingRequest.company_name}</p>
                                <p className="text-sm text-neu-text-secondary">Contact: {reviewingRequest.user_email}</p>
                                <p className="text-sm text-neu-text-secondary">Phone: {reviewingRequest.phone_number}</p>
                            </div>
                            <div>
                                <p className="font-medium">Business Type: {reviewingRequest.business_type?.replace('_', ' ')}</p>
                                <p className="text-sm text-neu-text-secondary">Entity: {reviewingRequest.entity_name}</p>
                                <p className="text-sm text-neu-text-secondary">
                                    Submitted: {format(new Date(reviewingRequest.created_date), 'PPP')}
                                </p>
                            </div>
                        </div>

                        <div>
                            <p className="font-medium mb-2">Documents Submitted:</p>
                            <div className="space-y-1">
                                {reviewingRequest.documents && Object.entries(reviewingRequest.documents).map(([docType, url]) => (
                                    <div key={docType} className="flex items-center gap-2">
                                        <FileText className="w-4 h-4" />
                                        <a 
                                            href={url} 
                                            target="_blank" 
                                            rel="noopener noreferrer"
                                            className="text-neu-accent hover:underline"
                                        >
                                            {docType.replace('_', ' ').toUpperCase()}
                                        </a>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">Review Notes:</label>
                            <Textarea
                                value={reviewNotes}
                                onChange={(e) => setReviewNotes(e.target.value)}
                                placeholder="Add your review notes here..."
                                className="neu-inset border-0"
                                rows={3}
                            />
                        </div>

                        <div className="flex items-center gap-3">
                            <Button
                                onClick={() => handleReview(reviewingRequest, 'approved')}
                                className="bg-green-600 hover:bg-green-700 text-white"
                            >
                                <CheckCircle className="w-4 h-4 mr-2" />
                                Approve
                            </Button>
                            <Button
                                onClick={() => handleReview(reviewingRequest, 'rejected')}
                                className="bg-red-600 hover:bg-red-700 text-white"
                            >
                                <XCircle className="w-4 h-4 mr-2" />
                                Reject
                            </Button>
                            <Button
                                variant="outline"
                                onClick={() => {
                                    setReviewingRequest(null);
                                    setReviewNotes('');
                                }}
                                className="neu-button"
                            >
                                Cancel
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Previously Reviewed */}
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle className="text-neu-text-primary">
                        Previously Reviewed ({reviewedRequests.length})
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {reviewedRequests.length > 0 ? (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Company</TableHead>
                                    <TableHead>Decision</TableHead>
                                    <TableHead>Reviewed By</TableHead>
                                    <TableHead>Review Date</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {reviewedRequests.slice(0, 10).map(request => (
                                    <TableRow key={request.id}>
                                        <TableCell>
                                            <div>
                                                <p className="font-medium">{request.company_name}</p>
                                                <p className="text-sm text-neu-text-secondary">{request.user_email}</p>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge className={statusColors[request.status]}>
                                                {request.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>{request.reviewed_by || 'Unknown'}</TableCell>
                                        <TableCell>
                                            {request.review_date ? format(new Date(request.review_date), 'MMM dd, yyyy') : 'N/A'}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    ) : (
                        <p className="text-center py-8 text-neu-text-secondary">No reviewed requests yet.</p>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}