import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { MessageSquare, Eye, CheckCircle, Building, Phone, Mail, BarChart3, DollarSign } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { ConsultationRequest } from '@/api/entities';
import { AdminAuditLog } from '@/api/entities';
import { User } from '@/api/entities';
import { Invoice } from '@/api/entities';
import { Expense } from '@/api/entities';
import { Customer } from '@/api/entities';
import { CompanyProfile } from '@/api/entities';

export default function AdminConsultationRequests() {
    const [consultations, setConsultations] = useState([]);
    const [selectedConsultation, setSelectedConsultation] = useState(null);
    const [companyFinancialData, setCompanyFinancialData] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [response, setResponse] = useState('');
    const { toast } = useToast();

    useEffect(() => {
        loadConsultations();
    }, []);

    const loadConsultations = async () => {
        setIsLoading(true);
        try {
            const allConsultations = await ConsultationRequest.list('-created_date');
            setConsultations(allConsultations);
        } catch (error) {
            console.error('Failed to load consultations:', error);
            toast({
                title: 'Error',
                description: 'Failed to load consultation requests.',
                variant: 'destructive'
            });
        } finally {
            setIsLoading(false);
        }
    };

    const loadCompanyFinancialData = async (companyId) => {
        try {
            // Load company's financial data for better consultation advice
            const [invoices, expenses, customers, companyProfiles] = await Promise.all([
                Invoice.filter({ company_id: companyId }),
                Expense.filter({ company_id: companyId }),
                Customer.filter({ company_id: companyId }),
                CompanyProfile.filter({ company_id: companyId })
            ]);

            const totalRevenue = invoices.reduce((sum, inv) => sum + (inv.total_amount || 0), 0);
            const totalExpenses = expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
            const netProfit = totalRevenue - totalExpenses;
            
            const overdueInvoices = invoices.filter(inv => 
                inv.status !== 'paid' && inv.due_date && new Date(inv.due_date) < new Date()
            );

            setCompanyFinancialData({
                companyProfile: companyProfiles[0] || null,
                metrics: {
                    totalRevenue,
                    totalExpenses,
                    netProfit,
                    profitMargin: totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0,
                    overdueAmount: overdueInvoices.reduce((sum, inv) => sum + (inv.total_amount || 0), 0),
                    customerCount: customers.length,
                    avgTransactionValue: invoices.length > 0 ? totalRevenue / invoices.length : 0
                },
                recentActivity: {
                    recentInvoices: invoices.slice(-5),
                    recentExpenses: expenses.slice(-5),
                    topCustomers: customers
                        .map(customer => ({
                            ...customer,
                            totalSpent: invoices
                                .filter(inv => inv.customer_id === customer.id)
                                .reduce((sum, inv) => sum + (inv.total_amount || 0), 0)
                        }))
                        .sort((a, b) => b.totalSpent - a.totalSpent)
                        .slice(0, 5)
                }
            });
        } catch (error) {
            console.error('Failed to load company financial data:', error);
            toast({
                title: 'Warning',
                description: 'Could not load complete financial data for this company.',
                variant: 'destructive'
            });
        }
    };

    const handleViewConsultation = async (consultation) => {
        setSelectedConsultation(consultation);
        setResponse('');
        
        if (consultation.company_id) {
            await loadCompanyFinancialData(consultation.company_id);
        }
    };

    const handleCompleteConsultation = async () => {
        if (!selectedConsultation || !response.trim()) {
            toast({
                title: 'Error',
                description: 'Please provide a response before completing.',
                variant: 'destructive'
            });
            return;
        }

        try {
            const user = await User.me();
            
            await ConsultationRequest.update(selectedConsultation.id, {
                status: 'completed',
                admin_response: response,
                completed_by: user.email,
                completed_date: new Date().toISOString()
            });

            // Log the action
            await AdminAuditLog.create({
                admin_email: user.email,
                admin_name: user.full_name,
                admin_type: user.role === 'admin' ? 'admin' : 'sub_admin',
                action: 'completed_consultation',
                target_entity: 'consultation_request',
                target_id: selectedConsultation.id,
                details: {
                    company_name: selectedConsultation.company_name,
                    user_email: selectedConsultation.user_email,
                    response_provided: true
                }
            });

            toast({
                title: 'Consultation Completed',
                description: 'Response has been sent to the client.'
            });

            setSelectedConsultation(null);
            setCompanyFinancialData(null);
            setResponse('');
            loadConsultations();
        } catch (error) {
            console.error('Failed to complete consultation:', error);
            toast({
                title: 'Error',
                description: 'Failed to complete consultation. Please try again.',
                variant: 'destructive'
            });
        }
    };

    const getStatusBadge = (status) => {
        const variants = {
            pending: 'default',
            contacted: 'secondary',
            completed: 'default',
            cancelled: 'destructive'
        };
        return <Badge variant={variants[status]}>{status.toUpperCase()}</Badge>;
    };

    return (
        <div className="space-y-6">
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <MessageSquare className="w-6 h-6 text-neu-accent" />
                        Consultation Requests
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex justify-center p-8">
                            <div className="animate-spin w-6 h-6 border-2 border-neu-accent border-t-transparent rounded-full" />
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Company</TableHead>
                                    <TableHead>Contact Details</TableHead>
                                    <TableHead>Request</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {consultations.map((consultation) => (
                                    <TableRow key={consultation.id}>
                                        <TableCell className="font-medium">
                                            <div className="flex items-center gap-2">
                                                <Building className="w-4 h-4 text-neu-accent" />
                                                {consultation.company_name}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="space-y-1 text-sm">
                                                <div className="flex items-center gap-1">
                                                    <Mail className="w-3 h-3" />
                                                    {consultation.user_email}
                                                </div>
                                                {consultation.phone_number && (
                                                    <div className="flex items-center gap-1">
                                                        <Phone className="w-3 h-3" />
                                                        {consultation.phone_number}
                                                    </div>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="max-w-xs">
                                            <p className="text-sm truncate">
                                                {consultation.request_message}
                                            </p>
                                        </TableCell>
                                        <TableCell>{getStatusBadge(consultation.status)}</TableCell>
                                        <TableCell>{new Date(consultation.created_date).toLocaleDateString()}</TableCell>
                                        <TableCell>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleViewConsultation(consultation)}
                                            >
                                                <Eye className="w-4 h-4" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            {/* Consultation Details Dialog */}
            <Dialog open={!!selectedConsultation} onOpenChange={() => setSelectedConsultation(null)}>
                <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Consultation Request - {selectedConsultation?.company_name}</DialogTitle>
                    </DialogHeader>
                    {selectedConsultation && (
                        <div className="space-y-6">
                            {/* Client Information */}
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-lg">Client Information</CardTitle>
                                </CardHeader>
                                <CardContent className="grid grid-cols-2 gap-4">
                                    <div>
                                        <Label className="text-sm font-medium">Company</Label>
                                        <p>{selectedConsultation.company_name}</p>
                                    </div>
                                    <div>
                                        <Label className="text-sm font-medium">Contact Person</Label>
                                        <p>{selectedConsultation.user_name}</p>
                                    </div>
                                    <div>
                                        <Label className="text-sm font-medium">Email</Label>
                                        <p>{selectedConsultation.user_email}</p>
                                    </div>
                                    <div>
                                        <Label className="text-sm font-medium">Phone</Label>
                                        <p>{selectedConsultation.phone_number || 'Not provided'}</p>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Request Details */}
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-lg">Request Details</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="neu-inset p-4 rounded-xl">
                                        <p className="text-neu-text-primary">{selectedConsultation.request_message}</p>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Financial Data */}
                            {companyFinancialData && (
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-lg">Company Financial Overview</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <Tabs defaultValue="metrics">
                                            <TabsList>
                                                <TabsTrigger value="metrics">Key Metrics</TabsTrigger>
                                                <TabsTrigger value="activity">Recent Activity</TabsTrigger>
                                            </TabsList>
                                            
                                            <TabsContent value="metrics" className="space-y-4">
                                                <div className="grid grid-cols-3 gap-4">
                                                    <div className="neu-inset p-4 rounded-xl text-center">
                                                        <div className="flex items-center justify-center gap-2 mb-2">
                                                            <DollarSign className="w-4 h-4 text-green-600" />
                                                            <span className="text-sm font-medium">Total Revenue</span>
                                                        </div>
                                                        <p className="text-lg font-bold">
                                                            KES {companyFinancialData.metrics.totalRevenue.toLocaleString()}
                                                        </p>
                                                    </div>
                                                    <div className="neu-inset p-4 rounded-xl text-center">
                                                        <div className="flex items-center justify-center gap-2 mb-2">
                                                            <BarChart3 className="w-4 h-4 text-blue-600" />
                                                            <span className="text-sm font-medium">Profit Margin</span>
                                                        </div>
                                                        <p className="text-lg font-bold">
                                                            {companyFinancialData.metrics.profitMargin.toFixed(1)}%
                                                        </p>
                                                    </div>
                                                    <div className="neu-inset p-4 rounded-xl text-center">
                                                        <div className="flex items-center justify-center gap-2 mb-2">
                                                            <Building className="w-4 h-4 text-purple-600" />
                                                            <span className="text-sm font-medium">Customers</span>
                                                        </div>
                                                        <p className="text-lg font-bold">
                                                            {companyFinancialData.metrics.customerCount}
                                                        </p>
                                                    </div>
                                                </div>
                                                
                                                {companyFinancialData.metrics.overdueAmount > 0 && (
                                                    <div className="bg-red-50 border border-red-200 p-4 rounded-xl">
                                                        <h4 className="font-semibold text-red-800 mb-1">Outstanding Receivables</h4>
                                                        <p className="text-red-600">
                                                            KES {companyFinancialData.metrics.overdueAmount.toLocaleString()} in overdue invoices
                                                        </p>
                                                    </div>
                                                )}
                                            </TabsContent>
                                            
                                            <TabsContent value="activity" className="space-y-4">
                                                <div className="grid md:grid-cols-2 gap-4">
                                                    <div>
                                                        <h4 className="font-semibold mb-2">Recent Invoices</h4>
                                                        <div className="space-y-2">
                                                            {companyFinancialData.recentActivity.recentInvoices.map(invoice => (
                                                                <div key={invoice.id} className="neu-inset p-2 rounded text-sm">
                                                                    <div className="flex justify-between">
                                                                        <span>{invoice.client_name}</span>
                                                                        <span>KES {invoice.total_amount?.toLocaleString()}</span>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                    
                                                    <div>
                                                        <h4 className="font-semibold mb-2">Top Customers</h4>
                                                        <div className="space-y-2">
                                                            {companyFinancialData.recentActivity.topCustomers.map(customer => (
                                                                <div key={customer.id} className="neu-inset p-2 rounded text-sm">
                                                                    <div className="flex justify-between">
                                                                        <span>{customer.customer_name}</span>
                                                                        <span>KES {customer.totalSpent?.toLocaleString()}</span>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>
                                            </TabsContent>
                                        </Tabs>
                                    </CardContent>
                                </Card>
                            )}

                            {/* Response Section */}
                            {selectedConsultation.status === 'pending' && (
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-lg">Provide Consultation Response</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div>
                                            <Label htmlFor="response">Response to Client</Label>
                                            <Textarea
                                                id="response"
                                                placeholder="Provide detailed advice and recommendations based on their request and financial data..."
                                                value={response}
                                                onChange={(e) => setResponse(e.target.value)}
                                                rows={8}
                                                className="neu-inset border-0"
                                            />
                                        </div>

                                        <div className="flex justify-end">
                                            <Button
                                                onClick={handleCompleteConsultation}
                                                disabled={!response.trim()}
                                                className="bg-green-600 hover:bg-green-700 text-white gap-2"
                                            >
                                                <CheckCircle className="w-4 h-4" />
                                                Complete Consultation
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            )}

                            {/* Completed Response */}
                            {selectedConsultation.status === 'completed' && selectedConsultation.admin_response && (
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-lg">Response Provided</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="neu-inset p-4 rounded-xl">
                                            <p className="text-neu-text-primary whitespace-pre-wrap">
                                                {selectedConsultation.admin_response}
                                            </p>
                                        </div>
                                        <div className="mt-2 text-sm text-neu-text-secondary">
                                            Completed by: {selectedConsultation.completed_by} on {' '}
                                            {selectedConsultation.completed_date && 
                                                new Date(selectedConsultation.completed_date).toLocaleDateString()
                                            }
                                        </div>
                                    </CardContent>
                                </Card>
                            )}
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}