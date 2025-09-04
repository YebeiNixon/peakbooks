import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Calendar, Shield, AlertTriangle, CheckCircle2, FileText, Clock } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

export default function ComplianceAlerts({ companyProfile }) {
    const [alerts, setAlerts] = useState([]);
    const { toast } = useToast();

    useEffect(() => {
        generateComplianceAlerts();
    }, [companyProfile]);

    const generateComplianceAlerts = () => {
        const currentDate = new Date();
        const alerts = [];

        // VAT Returns (Kenya specific)
        if (companyProfile?.country_of_operation === 'Kenya') {
            const vatDueDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 20);
            if (currentDate.getDate() >= 15 && currentDate.getDate() <= 20) {
                alerts.push({
                    id: 'vat_due',
                    type: 'tax',
                    title: 'VAT Returns Due Soon',
                    message: `VAT returns are due on ${vatDueDate.toLocaleDateString()}`,
                    priority: 'high',
                    dueDate: vatDueDate,
                    action: 'Generate VAT Return'
                });
            }
        }

        // Business License Renewal
        alerts.push({
            id: 'license_renewal',
            type: 'license',
            title: 'Business License Renewal',
            message: 'Annual business license renewal is due in 30 days',
            priority: 'medium',
            dueDate: new Date(currentDate.getTime() + 30 * 24 * 60 * 60 * 1000),
            action: 'Renew License'
        });

        // Insurance Policy
        alerts.push({
            id: 'insurance_renewal',
            type: 'insurance',
            title: 'Insurance Policy Renewal',
            message: 'Business insurance policy expires in 45 days',
            priority: 'medium',
            dueDate: new Date(currentDate.getTime() + 45 * 24 * 60 * 60 * 1000),
            action: 'Review Policy'
        });

        // Audit Trail
        alerts.push({
            id: 'audit_backup',
            type: 'audit',
            title: 'Monthly Audit Backup',
            message: 'Schedule monthly backup of financial records',
            priority: 'low',
            dueDate: new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1),
            action: 'Create Backup'
        });

        setAlerts(alerts);
    };

    const handleAlertAction = (alertId) => {
        setAlerts(prev => prev.map(alert => 
            alert.id === alertId ? { ...alert, completed: true } : alert
        ));
        
        toast({
            title: "Action Completed",
            description: "Compliance action has been completed",
            variant: "default"
        });
    };

    const getPriorityColor = (priority) => {
        switch (priority) {
            case 'high': return 'border-red-200 bg-red-50';
            case 'medium': return 'border-yellow-200 bg-yellow-50';
            case 'low': return 'border-blue-200 bg-blue-50';
            default: return 'border-gray-200 bg-gray-50';
        }
    };

    const getPriorityIcon = (priority) => {
        switch (priority) {
            case 'high': return <AlertTriangle className="h-4 w-4 text-red-600" />;
            case 'medium': return <Clock className="h-4 w-4 text-yellow-600" />;
            case 'low': return <FileText className="h-4 w-4 text-blue-600" />;
            default: return <Shield className="h-4 w-4 text-gray-600" />;
        }
    };

    const getTypeIcon = (type) => {
        switch (type) {
            case 'tax': return '📊';
            case 'license': return '📋';
            case 'insurance': return '🛡️';
            case 'audit': return '📁';
            default: return '⚠️';
        }
    };

    const getDaysUntilDue = (dueDate) => {
        const today = new Date();
        const due = new Date(dueDate);
        const diffTime = due - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays;
    };

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Shield className="w-5 h-5 text-neu-accent" />
                    Compliance & Risk Management
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* Summary Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="neu-inset p-3 rounded-xl text-center">
                        <div className="text-lg font-bold text-red-600">
                            {alerts.filter(a => a.priority === 'high' && !a.completed).length}
                        </div>
                        <div className="text-xs text-neu-text-secondary">High Priority</div>
                    </div>
                    <div className="neu-inset p-3 rounded-xl text-center">
                        <div className="text-lg font-bold text-yellow-600">
                            {alerts.filter(a => a.priority === 'medium' && !a.completed).length}
                        </div>
                        <div className="text-xs text-neu-text-secondary">Medium Priority</div>
                    </div>
                    <div className="neu-inset p-3 rounded-xl text-center">
                        <div className="text-lg font-bold text-green-600">
                            {alerts.filter(a => a.completed).length}
                        </div>
                        <div className="text-xs text-neu-text-secondary">Completed</div>
                    </div>
                </div>

                {/* Compliance Alerts */}
                <div className="space-y-3">
                    {alerts.filter(alert => !alert.completed).map(alert => (
                        <Alert key={alert.id} className={getPriorityColor(alert.priority)}>
                            <div className="flex items-start justify-between w-full">
                                <div className="flex items-start gap-3">
                                    <div className="flex items-center gap-2">
                                        {getPriorityIcon(alert.priority)}
                                        <span className="text-lg">{getTypeIcon(alert.type)}</span>
                                    </div>
                                    <div className="flex-1">
                                        <AlertDescription>
                                            <div className="flex justify-between items-start mb-2">
                                                <strong className={`${
                                                    alert.priority === 'high' ? 'text-red-800' :
                                                    alert.priority === 'medium' ? 'text-yellow-800' :
                                                    'text-blue-800'
                                                }`}>
                                                    {alert.title}
                                                </strong>
                                                <Badge className={`${
                                                    getDaysUntilDue(alert.dueDate) <= 7 ? 'bg-red-100 text-red-800' :
                                                    getDaysUntilDue(alert.dueDate) <= 30 ? 'bg-yellow-100 text-yellow-800' :
                                                    'bg-green-100 text-green-800'
                                                }`}>
                                                    {getDaysUntilDue(alert.dueDate)} days left
                                                </Badge>
                                            </div>
                                            <p className={`text-sm mb-3 ${
                                                alert.priority === 'high' ? 'text-red-700' :
                                                alert.priority === 'medium' ? 'text-yellow-700' :
                                                'text-blue-700'
                                            }`}>
                                                {alert.message}
                                            </p>
                                            <Button
                                                size="sm"
                                                onClick={() => handleAlertAction(alert.id)}
                                                className="neu-button-interactive"
                                            >
                                                <CheckCircle2 className="w-3 h-3 mr-1" />
                                                {alert.action}
                                            </Button>
                                        </AlertDescription>
                                    </div>
                                </div>
                            </div>
                        </Alert>
                    ))}
                </div>

                {/* Completed Items */}
                {alerts.filter(alert => alert.completed).length > 0 && (
                    <div className="neu-inset p-4 rounded-xl">
                        <h5 className="font-medium text-neu-text-primary mb-3">
                            ✅ Recently Completed
                        </h5>
                        <div className="space-y-2">
                            {alerts.filter(alert => alert.completed).map(alert => (
                                <div key={alert.id} className="flex items-center gap-2 text-sm text-neu-text-secondary">
                                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                                    <span>{alert.title}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Compliance Tips */}
                <div className="neu-inset p-4 rounded-xl">
                    <h5 className="font-medium text-neu-text-primary mb-3">
                        💡 Compliance Best Practices:
                    </h5>
                    <ul className="text-sm text-neu-text-secondary space-y-2">
                        <li className="flex items-start gap-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
                            <span>Set up automated reminders for all recurring compliance requirements</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                            <span>Maintain digital copies of all licenses, permits, and certificates</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <div className="w-2 h-2 bg-purple-500 rounded-full mt-2 flex-shrink-0"></div>
                            <span>Regular backup of financial records for audit purposes</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <div className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0"></div>
                            <span>Stay updated with regulatory changes in your industry</span>
                        </li>
                    </ul>
                </div>
            </CardContent>
        </Card>
    );
}