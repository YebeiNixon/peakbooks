import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

export default function AdvancedSettings() {
    const { toast } = useToast();

    const handleClearData = () => {
        if (window.confirm("Are you sure you want to delete all transactional data? This action is irreversible.")) {
            // In a real app, you'd call a backend function here.
            // For now, we'll just show a toast.
            console.warn("Data clearing initiated (simulation).");
            toast({
                title: "Data Cleared (Simulation)",
                description: "All transactional data has been cleared.",
                variant: "destructive"
            });
        }
    };

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle>Advanced Settings</CardTitle>
                <CardDescription>
                    Manage advanced configurations and system data. Use these settings with caution.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="p-6 border-l-4 border-red-500 bg-red-50 rounded-lg">
                    <div className="flex items-start gap-4">
                        <AlertTriangle className="h-6 w-6 text-red-600 mt-1" />
                        <div>
                            <h3 className="text-lg font-semibold text-red-800">Danger Zone</h3>
                            <p className="text-red-700 mt-1">
                                These actions are destructive and cannot be undone. Please be absolutely sure before proceeding.
                            </p>
                            <div className="mt-4">
                                <Button
                                    variant="destructive"
                                    onClick={handleClearData}
                                >
                                    <Trash2 className="w-4 h-4 mr-2" />
                                    Clear All Transactional Data
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}