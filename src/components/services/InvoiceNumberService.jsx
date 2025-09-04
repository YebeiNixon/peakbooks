import { CompanyProfile } from '@/api/entities';
import { User } from '@/api/entities';

const InvoiceNumberService = {
    getNextInvoiceNumber: async () => {
        const user = await User.me();
        if (!user || !user.company_id) {
            throw new Error("User or company not found.");
        }

        const profiles = await CompanyProfile.filter({ company_id: user.company_id });
        if (profiles.length === 0) {
            return "INV-1";
        }
        
        const profile = profiles[0];
        const prefix = profile.invoice_prefix || "INV-";
        const nextNumber = profile.next_invoice_number || 1;

        return `${prefix}${nextNumber}`;
    },

    incrementNextInvoiceNumber: async () => {
        const user = await User.me();
        if (!user || !user.company_id) return;
        
        const profiles = await CompanyProfile.filter({ company_id: user.company_id });
        if (profiles.length > 0) {
            const profile = profiles[0];
            const nextNumber = (profile.next_invoice_number || 1) + 1;
            await CompanyProfile.update(profile.id, { next_invoice_number: nextNumber });
        }
    }
};

export default InvoiceNumberService;