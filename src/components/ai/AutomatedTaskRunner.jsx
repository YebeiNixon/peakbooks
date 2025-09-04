import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Clock, Play, Pause, CheckCircle2, AlertCircle, Repeat, Calendar } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

export default function AutomatedTaskRunner() {
    const [automations, setAutomations] = useState([
        {
            id: 'auto-invoicing',
            name: 'Monthly Recurring Invoices',
            description: 'Automatically generate and send monthly invoices for recurring customers',
            frequency: 'monthly',
            nextRun: '2024-02-01',
            isEnabled: true,
            lastRun: '2024-01-01',
            status: 'active'
        },
        {
            id: 'expense-reminders',
            name: 'Expense Receipt Reminders',
            description: 'Remind team to upload receipts for expenses without documentation',
            frequency: 'weekly',
            nextRun: '2024-01-15',
            isEnabled: true,
            lastRun: '2024-01-08',
            status: 'active'
        },
        {
            id: 'overdue-followup',
            name: 'Overdue Invoice Follow-up',
            description: 'Send automated follow-up emails for overdue invoices',
            frequency: 'daily',
            nextRun: '2024-01-11',
            isEnabled: false,
            lastRun: '2024-01-10',
            status: 'paused'
        },
        {
            id: 'cash-flow-alerts',
            name: 'Cash Flow Alerts',
            description: 'Alert when cash flow drops below threshold or shows negative trends',
            frequency: 'daily',
            nextRun: '2024-01-11',
            isEnabled: true,
            lastRun: '2024-01-10',
            status: 'active'
        },
        {
            id: 'tax-deadline-reminders',
            name: 'Tax Deadline Reminders',
            description: 'Remind about upcoming tax filing deadlines and prepare required reports',
            frequency: 'monthly',
            nextRun: '2024-01-20',
            isEnabled: true,
            lastRun: null,
            status: 'pending'
        }
    ]);
    const { toast } = useToast();

    const toggleAutomation = (id, enabled) => {
        setAutomations(prev => prev.map(auto => 
            auto.id === id 
                ? { ...auto, isEnabled: enabled, status: enabled ? 'active' : 'paused' }
                : auto
        ));

        toast({
            title: enabled ? "Automation Enabled" : "Automation Paused",
            description: `${automations.find(a => a.id === id)?.name} has been ${enabled ? 'enabled' : 'paused'}`,
            variant: "default"
        });
    };

    const runAutomationNow = (id) => {
        const automation = automations.find(a => a.id === id);
        
        // Simulate running the automation
        toast({
            title: "Running Automation",
            description: `Executing ${automation.name}...`,
            variant: "default"
        });

        // Update last run time
        setTimeout(() => {
            setAutomations(prev => prev.map(auto => 
                auto.id === id 
                    ? { ...auto, lastRun: new Date().toISOString().split('T')[0] }
                    : auto
            ));

            toast({
                title: "Automation Complete",
                description: `${automation.name} completed successfully`,
                variant: "default"
            });
        }, 3000);
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'active': return 'bg-green-100 text-green-800';
            case 'paused': return 'bg-gray-100 text-gray-800';
            case 'pending': return 'bg-yellow-100 text-yellow-800';
            case 'error': return 'bg-red-100 text-red-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'active': return <CheckCircle2 className="w-4 h-4" />;
            case 'paused': return <Pause className="w-4 h-4" />;
            case 'pending': return <Clock className="w-4 h-4" />;
            case 'error': return <AlertCircle className="w-4 h-4" />;
            default: return <Clock className="w-4 h-4" />;
        }
    };

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Repeat className="w-5 h-5 text-neu-accent" />
                    Automated Tasks
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {automations.map(automation => (
                        <div key={automation.id} className="neu-inset p-4 rounded-xl">
                            <div className="flex items-start justify-between mb-3">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-2">
                                        <h4 className="font-medium text-neu-text-primary">
                                            {automation.name}
                                        </h4>
                                        <Badge className={getStatusColor(automation.status)}>
                                            {getStatusIcon(automation.status)}
                                            <span className="ml-1 capitalize">{automation.status}</span>
                                        </Badge>
                                    </div>
                                    <p className="text-sm text-neu-text-secondary mb-3">
                                        {automation.description}
                                    </p>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-neu-text-secondary">
                                        <div className="flex items-center gap-1">
                                            <Repeat className="w-3 h-3" />
                                            Runs {automation.frequency}
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <Calendar className="w-3 h-3" />
                                            Next: {automation.nextRun}
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <Clock className="w-3 h-3" />
                                            Last: {automation.lastRun || 'Never'}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 ml-4">
                                    <Switch
                                        checked={automation.isEnabled}
                                        onCheckedChange={(checked) => toggleAutomation(automation.id, checked)}
                                    />
                                    {automation.isEnabled && (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => runAutomationNow(automation.id)}
                                            className="neu-button text-xs"
                                        >
                                            <Play className="w-3 h-3 mr-1" />
                                            Run Now
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="mt-6 neu-inset p-4 rounded-xl">
                    <h4 className="font-medium text-neu-text-primary mb-2">
                        Automation Summary
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div className="text-center">
                            <div className="text-lg font-bold text-green-600">
                                {automations.filter(a => a.status === 'active').length}
                            </div>
                            <div className="text-neu-text-secondary">Active</div>
                        </div>
                        <div className="text-center">
                            <div className="text-lg font-bold text-gray-600">
                                {automations.filter(a => a.status === 'paused').length}
                            </div>
                            <div className="text-neu-text-secondary">Paused</div>
                        </div>
                        <div className="text-center">
                            <div className="text-lg font-bold text-yellow-600">
                                {automations.filter(a => a.status === 'pending').length}
                            </div>
                            <div className="text-neu-text-secondary">Pending</div>
                        </div>
                        <div className="text-center">
                            <div className="text-lg font-bold text-neu-accent">
                                {automations.filter(a => a.lastRun).length}
                            </div>
                            <div className="text-neu-text-secondary">Executed</div>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}