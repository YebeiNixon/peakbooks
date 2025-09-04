import { AuditLog } from '@/api/entities';
import { User } from '@/api/entities';

class AuditLogger {
    constructor() {
        this.user = null;
    }

    async init() {
        if (!this.user) {
            try {
                this.user = await User.me();
            } catch (e) {
                console.error("AuditLogger: Could not get user. Actions may not be logged.", e);
                this.user = { email: 'system@peakbooks.com', full_name: 'System User', company_id: null };
            }
        }
    }

    async logAction(action, description, details = {}, entityType = 'System', entityId = 'N/A', severity = 'low') {
        await this.init();
        
        try {
            await AuditLog.create({
                company_id: this.user.company_id || 'UNKNOWN',
                user_email: this.user.email,
                user_name: this.user.full_name,
                action: action,
                entity_type: entityType,
                entity_id: entityId,
                description: description,
                new_values: details,
                severity: severity
            });
        } catch (error) {
            console.error('Failed to write audit log:', error);
        }
    }
    
    async logCreate(entityType, entityId, entityName, data) {
        const description = `${entityType} '${entityName || entityId}' was created.`;
        await this.logAction('Create', description, data, entityType, entityId, 'medium');
    }

    async logUpdate(entityType, entityId, entityName, changes) {
        const description = `${entityType} '${entityName || entityId}' was updated.`;
        await this.logAction('Update', description, changes, entityType, entityId, 'medium');
    }

    async logDelete(entityType, entityId, entityName) {
        const description = `${entityType} '${entityName || entityId}' was deleted.`;
        await this.logAction('Delete', description, {}, entityType, entityId, 'high');
    }
}

// FIX: Export an instance of the class as the default export.
export default new AuditLogger();