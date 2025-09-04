/**
 * Advanced Multi-User Permission System
 * Role-based access control for different user types
 */

class PermissionService {
    constructor() {
        this.roleHierarchy = {
            'Director': 5,
            'Manager': 4,
            'Accountant': 3,
            'Auditor': 2,
            'Employee': 1
        };

        this.modulePermissions = {
            'Director': {
                dashboard: ['read', 'create', 'update', 'delete'],
                invoicing: ['read', 'create', 'update', 'delete', 'send', 'writeoff'],
                expenses: ['read', 'create', 'update', 'delete', 'approve'],
                transactions: ['read', 'create', 'update', 'delete'],
                reports: ['read', 'export', 'schedule'],
                inventory: ['read', 'create', 'update', 'delete', 'adjust'],
                payroll: ['read', 'create', 'update', 'delete', 'approve'],
                settings: ['read', 'update'],
                users: ['read', 'create', 'update', 'delete', 'invite'],
                audit: ['read', 'export']
            },
            'Manager': {
                dashboard: ['read'],
                invoicing: ['read', 'create', 'update', 'send'],
                expenses: ['read', 'create', 'update'],
                transactions: ['read', 'create', 'update'],
                reports: ['read', 'export'],
                inventory: ['read', 'create', 'update', 'adjust'],
                payroll: ['read', 'create', 'update'],
                settings: ['read'],
                users: ['read', 'invite'],
                audit: ['read']
            },
            'Accountant': {
                dashboard: ['read'],
                invoicing: ['read', 'create', 'update', 'send'],
                expenses: ['read', 'create', 'update'],
                transactions: ['read', 'create', 'update'],
                reports: ['read', 'export'],
                inventory: ['read', 'update'],
                payroll: ['read', 'create', 'update'],
                settings: ['read'],
                users: ['read'],
                audit: ['read']
            },
            'Auditor': {
                dashboard: ['read'],
                invoicing: ['read'],
                expenses: ['read'],
                transactions: ['read'],
                reports: ['read', 'export'],
                inventory: ['read'],
                payroll: ['read'],
                settings: ['read'],
                users: ['read'],
                audit: ['read', 'export']
            },
            'Employee': {
                dashboard: ['read'],
                invoicing: ['read'],
                expenses: ['read', 'create'],
                transactions: ['read'],
                reports: ['read'],
                inventory: ['read'],
                payroll: ['read'], // Only their own
                settings: [],
                users: [],
                audit: []
            }
        };

        this.dataFilters = {
            'Director': {}, // Can see all data
            'Manager': {}, // Can see all data
            'Accountant': {}, // Can see all data
            'Auditor': {}, // Can see all data (read-only)
            'Employee': {
                expenses: { created_by: '{{user.email}}' }, // Only their own expenses
                payroll: { employee_email: '{{user.email}}' }, // Only their own payroll
            }
        };
    }

    /**
     * Check if user has permission for a specific action on a module
     */
    hasPermission(userRole, module, action) {
        if (!userRole || !this.modulePermissions[userRole]) return false;
        
        const modulePerms = this.modulePermissions[userRole][module];
        return modulePerms && modulePerms.includes(action);
    }

    /**
     * Get all permissions for a user role
     */
    getUserPermissions(userRole) {
        return this.modulePermissions[userRole] || {};
    }

    /**
     * Check if user can access a specific module
     */
    canAccessModule(userRole, module) {
        const permissions = this.getUserPermissions(userRole);
        return permissions[module] && permissions[module].length > 0;
    }

    /**
     * Get data filters for a user role
     */
    getDataFilters(userRole) {
        return this.dataFilters[userRole] || {};
    }

    /**
     * Check if user role is higher in hierarchy
     */
    isHigherRole(userRole, comparisonRole) {
        const userLevel = this.roleHierarchy[userRole] || 0;
        const comparisonLevel = this.roleHierarchy[comparisonRole] || 0;
        return userLevel > comparisonLevel;
    }

    /**
     * Get available actions for a user on a specific module
     */
    getAvailableActions(userRole, module) {
        const permissions = this.getUserPermissions(userRole);
        return permissions[module] || [];
    }

    /**
     * Validate if user can perform bulk operations
     */
    canPerformBulkOperation(userRole, module, action) {
        const requiredRoles = ['Director', 'Manager'];
        return requiredRoles.includes(userRole) && this.hasPermission(userRole, module, action);
    }

    /**
     * Get restricted fields for a role (fields they cannot see/edit)
     */
    getRestrictedFields(userRole, module) {
        const restrictions = {
            'Employee': {
                'invoicing': ['cost_price', 'profit_margin'],
                'expenses': ['approval_status'],
                'reports': ['detailed_profit_analysis']
            },
            'Auditor': {
                '*': [] // Can see all fields but cannot edit
            }
        };

        return restrictions[userRole]?.[module] || restrictions[userRole]?.['*'] || [];
    }
}

export default new PermissionService();