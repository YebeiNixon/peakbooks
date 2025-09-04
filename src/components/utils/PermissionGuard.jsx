import React from 'react';
import { User } from '@/api/entities';
import PermissionService from '../services/PermissionService';
import { AlertTriangle, Lock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

/**
 * Component that wraps content and shows/hides based on user permissions
 */
export function PermissionGuard({ 
    children, 
    module, 
    action, 
    userRole, 
    fallback = null, 
    showErrorMessage = true 
}) {
    const hasPermission = userRole && PermissionService.hasPermission(userRole, module, action);

    if (!hasPermission) {
        if (showErrorMessage) {
            return (
                <Card className="neu-card border-red-200">
                    <CardContent className="p-6 text-center">
                        <Lock className="w-12 h-12 text-red-400 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-red-600 mb-2">Access Restricted</h3>
                        <p className="text-red-500">
                            You don't have permission to {action} {module}. Contact your administrator.
                        </p>
                    </CardContent>
                </Card>
            );
        }
        return fallback;
    }

    return children;
}

/**
 * Hook to check permissions
 */
export function usePermissions() {
    const [userRole, setUserRole] = React.useState(null);

    React.useEffect(() => {
        const fetchUserRole = async () => {
            try {
                const user = await User.me();
                setUserRole(user?.app_role);
            } catch (error) {
                console.error('Failed to fetch user role:', error);
            }
        };
        fetchUserRole();
    }, []);

    const hasPermission = (module, action) => {
        return userRole && PermissionService.hasPermission(userRole, module, action);
    };

    const canAccessModule = (module) => {
        return userRole && PermissionService.canAccessModule(userRole, module);
    };

    const getAvailableActions = (module) => {
        return userRole ? PermissionService.getAvailableActions(userRole, module) : [];
    };

    return {
        userRole,
        hasPermission,
        canAccessModule,
        getAvailableActions,
        isHigherRole: (comparisonRole) => PermissionService.isHigherRole(userRole, comparisonRole)
    };
}

/**
 * Component to show different content based on role
 */
export function RoleBasedContent({ roles, children, fallback = null }) {
    const { userRole } = usePermissions();
    
    if (!userRole || !roles.includes(userRole)) {
        return fallback;
    }
    
    return children;
}