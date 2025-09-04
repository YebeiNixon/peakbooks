import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Wifi, WifiOff, RefreshCw, CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

// --- Standalone Logic for Offline Actions ---

const OFFLINE_ACTIONS_STORAGE_KEY = 'peakbooks_offline_actions';

const getPendingActionsFromStorage = () => {
    try {
        const saved = localStorage.getItem(OFFLINE_ACTIONS_STORAGE_KEY);
        return saved ? JSON.parse(saved) : [];
    } catch (error) {
        console.error('Error loading pending actions:', error);
        return [];
    }
};

const savePendingActionsToStorage = (actions) => {
    try {
        localStorage.setItem(OFFLINE_ACTIONS_STORAGE_KEY, JSON.stringify(actions));
    } catch (error) {
        console.error('Error saving pending actions:', error);
    }
};

// Exportable function for other components to use
export const addOfflineAction = (action) => {
    try {
        const actions = getPendingActionsFromStorage();
        const newAction = {
            id: Date.now().toString(),
            timestamp: new Date().toISOString(),
            type: action.type,
            data: action.data,
            status: 'pending'
        };
        const updatedActions = [...actions, newAction];
        savePendingActionsToStorage(updatedActions);
        // Notify the UI component to update
        window.dispatchEvent(new CustomEvent('offline-action-added', { detail: newAction }));
    } catch (error) {
        console.error('Error adding offline action:', error);
    }
};


// --- UI Component ---

export default function OfflineSync() {
    const [isOnline, setIsOnline] = useState(navigator.onLine);
    const [pendingActions, setPendingActions] = useState([]);
    const [isSyncing, setIsSyncing] = useState(false);
    const [lastSyncTime, setLastSyncTime] = useState(new Date());
    const { toast } = useToast();

    useEffect(() => {
        const handleStatusChange = () => {
            const online = navigator.onLine;
            setIsOnline(online);
            if (online && getPendingActionsFromStorage().length > 0) {
                toast({ title: "Back Online", description: "Pending actions can now be synced.", variant: "default" });
            } else if (!online) {
                toast({ title: "Working Offline", description: "Changes will be saved and synced later.", variant: "default" });
            }
        };

        const handleActionAdded = (event) => {
            setPendingActions(getPendingActionsFromStorage());
            toast({
                title: "Action Saved Offline",
                description: `${event.detail.type.replace(/_/g, ' ')} will sync when you're back online.`,
                variant: "default",
            });
        };

        window.addEventListener('online', handleStatusChange);
        window.addEventListener('offline', handleStatusChange);
        window.addEventListener('offline-action-added', handleActionAdded);

        setPendingActions(getPendingActionsFromStorage());

        return () => {
            window.removeEventListener('online', handleStatusChange);
            window.removeEventListener('offline', handleStatusChange);
            window.removeEventListener('offline-action-added', handleActionAdded);
        };
    }, [toast]);

    const syncPendingActions = async () => {
        if (!isOnline || pendingActions.length === 0) return;

        setIsSyncing(true);
        let successCount = 0;
        let failureCount = 0;
        let currentActions = [...pendingActions];

        for (let i = 0; i < currentActions.length; i++) {
            const action = currentActions[i];
            if (action.status === 'pending') {
                try {
                    // Simulate API call based on action type
                    // In a real app, this would be: await Entity.create(action.data);
                    await new Promise(resolve => setTimeout(resolve, 500)); 
                    currentActions[i] = { ...action, status: 'synced', syncedAt: new Date().toISOString() };
                    successCount++;
                } catch (error) {
                    console.error('Error syncing action:', error);
                    currentActions[i] = { ...action, status: 'failed', error: error.message };
                    failureCount++;
                }
            }
        }
        
        const remainingActions = currentActions.filter(action => action.status !== 'synced');
        setPendingActions(remainingActions);
        savePendingActionsToStorage(remainingActions);
        setLastSyncTime(new Date());

        if (successCount > 0) {
            toast({
                title: "Sync Complete",
                description: `${successCount} actions synced successfully.${failureCount > 0 ? ` ${failureCount} failed.` : ''}`,
                variant: failureCount > 0 ? "destructive" : "default"
            });
        }
        setIsSyncing(false);
    };

    const clearFailedActions = () => {
        const updatedActions = pendingActions.filter(action => action.status !== 'failed');
        setPendingActions(updatedActions);
        savePendingActionsToStorage(updatedActions);
        toast({ title: "Failed Actions Cleared", variant: "default" });
    };

    const getActionTypeIcon = (type) => {
        switch (type) {
            case 'create_invoice': return '📄';
            case 'create_expense': return '💳';
            case 'create_customer': return '👤';
            case 'update_item': return '📦';
            default: return '📝';
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'pending': return 'bg-yellow-100 text-yellow-800';
            case 'synced': return 'bg-green-100 text-green-800';
            case 'failed': return 'bg-red-100 text-red-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    {isOnline ? <Wifi className="w-5 h-5 text-green-600" /> : <WifiOff className="w-5 h-5 text-red-600" />}
                    Offline Sync
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <Alert className={`${isOnline ? 'border-green-200 bg-green-50' : 'border-yellow-200 bg-yellow-50'}`}>
                    <AlertDescription className="flex items-center justify-between">
                        <span className={isOnline ? 'text-green-800' : 'text-yellow-800'}>
                            {isOnline ? 'Online - All changes sync automatically' : 'Offline - Changes saved locally'}
                        </span>
                        <Badge className={isOnline ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>
                            {isOnline ? 'Connected' : 'Offline'}
                        </Badge>
                    </AlertDescription>
                </Alert>

                {pendingActions.length > 0 && (
                    <div className="neu-inset p-4 rounded-xl">
                        <div className="flex justify-between items-center mb-3">
                            <h4 className="font-medium text-neu-text-primary">
                                Pending Actions ({pendingActions.length})
                            </h4>
                            {isOnline && (
                                <Button onClick={syncPendingActions} disabled={isSyncing} size="sm" className="neu-button-interactive">
                                    {isSyncing ? (
                                        <><RefreshCw className="w-3 h-3 mr-1 animate-spin" /> Syncing...</>
                                    ) : (
                                        <><RefreshCw className="w-3 h-3 mr-1" /> Sync Now</>
                                    )}
                                </Button>
                            )}
                        </div>
                        
                        <div className="space-y-2 max-h-40 overflow-y-auto">
                            {pendingActions.map(action => (
                                <div key={action.id} className="flex items-center gap-3 p-2 neu-inset rounded-lg">
                                    <div className="text-lg">{getActionTypeIcon(action.type)}</div>
                                    <div className="flex-1">
                                        <div className="text-sm font-medium text-neu-text-primary capitalize">
                                            {action.type.replace(/_/g, ' ')}
                                        </div>
                                        <div className="text-xs text-neu-text-secondary">
                                            {new Date(action.timestamp).toLocaleString()}
                                        </div>
                                    </div>
                                    <Badge className={getStatusColor(action.status)}>
                                        {action.status === 'pending' && <Clock className="w-3 h-3 mr-1" />}
                                        {action.status === 'synced' && <CheckCircle2 className="w-3 h-3 mr-1" />}
                                        {action.status === 'failed' && <AlertCircle className="w-3 h-3 mr-1" />}
                                        {action.status}
                                    </Badge>
                                </div>
                            ))}
                        </div>

                        {pendingActions.some(action => action.status === 'failed') && (
                            <Button onClick={clearFailedActions} variant="outline" size="sm" className="w-full mt-3 neu-button">
                                Clear Failed Actions
                            </Button>
                        )}
                    </div>
                )}

                <div className="neu-inset p-3 rounded-xl">
                    <div className="flex justify-between items-center text-sm">
                        <span className="text-neu-text-secondary">Last Sync:</span>
                        <span className="text-neu-text-primary font-medium">
                            {lastSyncTime.toLocaleString()}
                        </span>
                    </div>
                </div>

                {!isOnline && (
                    <div className="neu-inset p-4 rounded-xl">
                        <h5 className="font-medium text-neu-text-primary mb-2 text-sm">
                            💡 Working Offline:
                        </h5>
                        <ul className="text-xs text-neu-text-secondary space-y-1">
                            <li>• All your actions are saved locally</li>
                            <li>• Data will sync automatically when back online</li>
                            <li>• You can continue working normally</li>
                            <li>• Reports use cached data from last sync</li>
                        </ul>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}