import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Send, FileText, Loader2, Download, Share2, Mail } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

export default function QuickReportsGenerator({ companyProfile }) {
    const [selectedReport, setSelectedReport] = useState('');
    const [selectedPeriod, setSelectedPeriod] = useState('this_month');
    const [deliveryMethod, setDeliveryMethod] = useState('whatsapp');
    const [isGenerating, setIsGenerating] = useState(false);
    const { toast } = useToast();

    const reports = [
        {
            id: 'profit_loss',
            name: 'Profit & Loss',
            description: 'Revenue vs expenses summary',
            icon: '📊',
            estimatedTime: '30 seconds'
        },
        {
            id: 'cash_flow',
            name: 'Cash Flow',
            description: 'Money in vs money out',
            icon: '💰',
            estimatedTime: '20 seconds'
        },
        {
            id: 'sales_summary',
            name: 'Sales Summary',
            description: 'Top customers and products',
            icon: '📈',
            estimatedTime: '25 seconds'
        },
        {
            id: 'expense_analysis',
            name: 'Expense Breakdown',
            description: 'Spending by category',
            icon: '💳',
            estimatedTime: '20 seconds'
        },
        {
            id: 'outstanding_invoices',
            name: 'Outstanding Invoices',
            description: 'Overdue payments',
            icon: '⏰',
            estimatedTime: '15 seconds'
        }
    ];

    const deliveryMethods = [
        {
            id: 'whatsapp',
            name: 'WhatsApp',
            icon: '💬',
            description: 'Send via WhatsApp Business'
        },
        {
            id: 'email',
            name: 'Email',
            icon: '📧',
            description: 'Send to email addresses'
        },
        {
            id: 'download',
            name: 'Download',
            icon: '⬇️',
            description: 'Download to device'
        }
    ];

    const generateAndSendReport = async () => {
        if (!selectedReport) {
            toast({
                title: "Select Report",
                description: "Please choose a report type first",
                variant: "destructive"
            });
            return;
        }

        setIsGenerating(true);
        try {
            const reportData = reports.find(r => r.id === selectedReport);
            
            // Simulate report generation
            await new Promise(resolve => setTimeout(resolve, 3000));
            
            // Simulate delivery
            let deliveryMessage = '';
            switch (deliveryMethod) {
                case 'whatsapp':
                    deliveryMessage = 'Report sent via WhatsApp Business';
                    break;
                case 'email':
                    deliveryMessage = 'Report emailed to your stakeholders';
                    break;
                case 'download':
                    deliveryMessage = 'Report downloaded to your device';
                    break;
            }

            toast({
                title: "Report Generated & Sent!",
                description: `${reportData.name} for ${selectedPeriod} - ${deliveryMessage}`,
                variant: "default"
            });

        } catch (error) {
            console.error('Error generating report:', error);
            toast({
                title: "Generation Failed",
                description: "Failed to generate report. Please try again.",
                variant: "destructive"
            });
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-neu-accent" />
                    One-Tap Reports
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Report Selection */}
                <div>
                    <label className="text-sm font-medium text-neu-text-primary mb-3 block">
                        Choose Report Type
                    </label>
                    <div className="grid gap-3">
                        {reports.map(report => (
                            <div
                                key={report.id}
                                onClick={() => setSelectedReport(report.id)}
                                className={`neu-inset p-4 rounded-xl cursor-pointer transition-all ${
                                    selectedReport === report.id ? 'ring-2 ring-neu-accent' : ''
                                }`}
                            >
                                <div className="flex items-center gap-3">
                                    <div className="text-2xl">{report.icon}</div>
                                    <div className="flex-1">
                                        <h4 className="font-medium text-neu-text-primary">
                                            {report.name}
                                        </h4>
                                        <p className="text-sm text-neu-text-secondary">
                                            {report.description}
                                        </p>
                                    </div>
                                    <Badge className="bg-blue-100 text-blue-800 text-xs">
                                        {report.estimatedTime}
                                    </Badge>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Period Selection */}
                <div>
                    <label className="text-sm font-medium text-neu-text-primary mb-2 block">
                        Report Period
                    </label>
                    <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                        <SelectTrigger className="neu-inset">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="today">Today</SelectItem>
                            <SelectItem value="yesterday">Yesterday</SelectItem>
                            <SelectItem value="this_week">This Week</SelectItem>
                            <SelectItem value="last_week">Last Week</SelectItem>
                            <SelectItem value="this_month">This Month</SelectItem>
                            <SelectItem value="last_month">Last Month</SelectItem>
                            <SelectItem value="this_quarter">This Quarter</SelectItem>
                            <SelectItem value="this_year">This Year</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                {/* Delivery Method */}
                <div>
                    <label className="text-sm font-medium text-neu-text-primary mb-3 block">
                        How to Send
                    </label>
                    <div className="grid gap-2">
                        {deliveryMethods.map(method => (
                            <div
                                key={method.id}
                                onClick={() => setDeliveryMethod(method.id)}
                                className={`neu-inset p-3 rounded-xl cursor-pointer transition-all ${
                                    deliveryMethod === method.id ? 'ring-2 ring-neu-accent' : ''
                                }`}
                            >
                                <div className="flex items-center gap-3">
                                    <div className="text-lg">{method.icon}</div>
                                    <div className="flex-1">
                                        <h5 className="font-medium text-neu-text-primary text-sm">
                                            {method.name}
                                        </h5>
                                        <p className="text-xs text-neu-text-secondary">
                                            {method.description}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Generate Button */}
                <Button
                    onClick={generateAndSendReport}
                    disabled={isGenerating || !selectedReport}
                    className="w-full neu-button-interactive h-12"
                >
                    {isGenerating ? (
                        <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Generating Report...
                        </>
                    ) : (
                        <>
                            <Send className="w-4 h-4 mr-2" />
                            Generate & Send Report
                        </>
                    )}
                </Button>

                {/* Quick Tips */}
                <div className="neu-inset p-4 rounded-xl">
                    <h5 className="font-medium text-neu-text-primary mb-2 text-sm">
                        💡 Quick Tips:
                    </h5>
                    <ul className="text-xs text-neu-text-secondary space-y-1">
                        <li>• Reports are generated in real-time from your latest data</li>
                        <li>• WhatsApp delivery works with WhatsApp Business API</li>
                        <li>• Email reports include interactive charts and summaries</li>
                        <li>• All reports are automatically formatted for mobile viewing</li>
                    </ul>
                </div>
            </CardContent>
        </Card>
    );
}