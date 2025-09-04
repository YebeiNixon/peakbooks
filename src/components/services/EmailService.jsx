import { sendEmail } from '@/api/functions';

class EmailService {
    
    static async sendBrandedEmail({ to, subject, body, fromName = 'PeakBooks Team' }) {
        try {
            const response = await sendEmail({
                to: to,
                subject: subject,
                htmlContent: body,
                fromName: fromName
            });
            
            return response.data;
        } catch (error) {
            console.error('Email service error:', error);
            throw error;
        }
    }

    // Send invoice to customer
    static async sendInvoice(invoice, customerEmail, companyProfile) {
        const subject = `Invoice ${invoice.invoice_number} from ${companyProfile.company_name}`;
        
        const htmlContent = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); padding: 40px 20px; text-align: center;">
                    <h1 style="color: white; margin: 0; font-size: 28px;">Invoice from ${companyProfile.company_name}</h1>
                    <p style="color: #e0e7ff; margin: 10px 0;">Professional Business Accounting</p>
                </div>
                
                <div style="padding: 40px 20px; background: #f8f9fa;">
                    <h2 style="color: #333; margin-bottom: 20px;">Invoice #${invoice.invoice_number}</h2>
                    
                    <div style="background: white; padding: 30px; border-radius: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                        <p style="font-size: 16px; margin-bottom: 15px;"><strong>Invoice Date:</strong> ${new Date(invoice.invoice_date).toLocaleDateString()}</p>
                        <p style="font-size: 16px; margin-bottom: 15px;"><strong>Due Date:</strong> ${new Date(invoice.due_date).toLocaleDateString()}</p>
                        <p style="font-size: 18px; margin-bottom: 20px; color: #4f46e5;"><strong>Amount Due:</strong> KES ${invoice.total_amount.toLocaleString()}</p>
                        
                        <div style="margin: 30px 0; padding: 25px; background: #f0f9ff; border-radius: 8px; border-left: 4px solid #0ea5e9;">
                            <h3 style="margin: 0 0 15px 0; color: #0369a1;">💳 Payment Instructions</h3>
                            <p style="margin: 8px 0;"><strong>Bank:</strong> ${companyProfile.bank_details?.bank_name || 'Contact us for details'}</p>
                            <p style="margin: 8px 0;"><strong>Account:</strong> ${companyProfile.bank_details?.account_number || 'Available on request'}</p>
                            <p style="margin: 8px 0;"><strong>Account Name:</strong> ${companyProfile.bank_details?.account_name || companyProfile.company_name}</p>
                        </div>

                        <div style="margin: 25px 0; padding: 20px; background: #f0fdf4; border-radius: 8px; text-align: center;">
                            <p style="margin: 0; color: #166534; font-weight: 600;">Need help? Contact us at ${companyProfile.email || 'admin@peakbooks.app'}</p>
                        </div>
                    </div>
                    
                    <div style="text-align: center; margin-top: 40px; padding: 20px; background: white; border-radius: 8px;">
                        <p style="color: #6b7280; font-size: 14px; margin: 5px 0;">This invoice was generated using</p>
                        <h3 style="color: #4f46e5; margin: 0; font-size: 20px;">PeakBooks</h3>
                        <p style="color: #9ca3af; font-size: 12px; margin: 5px 0;">Professional Business Accounting Suite</p>
                    </div>
                </div>
            </div>
        `;

        return this.sendBrandedEmail({
            to: customerEmail,
            subject: subject,
            body: htmlContent,
            fromName: companyProfile.company_name
        });
    }

    // Send user invitation
    static async sendUserInvitation(invitation, inviteLink) {
        const subject = `You're invited to join ${invitation.company_name} on PeakBooks`;
        
        const htmlContent = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); padding: 40px 20px; text-align: center;">
                    <h1 style="color: white; margin: 0; font-size: 28px;">Welcome to PeakBooks!</h1>
                    <p style="color: #e0e7ff; margin: 10px 0;">You've been invited to join a business</p>
                </div>
                
                <div style="padding: 40px 20px; background: #f8f9fa;">
                    <div style="background: white; padding: 30px; border-radius: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                        <h2 style="color: #333; margin-bottom: 20px;">You're Invited! 🎉</h2>
                        
                        <p style="font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                            Hello <strong>${invitation.first_name} ${invitation.last_name}</strong>,
                        </p>
                        
                        <p style="font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                            You have been invited to join <strong>${invitation.company_name}</strong> on PeakBooks, 
                            Kenya's leading business accounting platform.
                        </p>
                        
                        <div style="background: #f0f9ff; padding: 20px; border-radius: 8px; margin: 25px 0;">
                            <p style="margin: 5px 0;"><strong>Your Role:</strong> ${invitation.app_role}</p>
                            <p style="margin: 5px 0;"><strong>Company:</strong> ${invitation.company_name}</p>
                            <p style="margin: 5px 0;"><strong>Invited by:</strong> ${invitation.invited_by}</p>
                        </div>
                        
                        <div style="text-align: center; margin: 40px 0;">
                            <a href="${inviteLink}" style="display: inline-block; background: #4f46e5; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">Accept Invitation</a>
                        </div>
                        
                        <p style="font-size: 14px; color: #6b7280; line-height: 1.5;">
                            This invitation will expire in 7 days. If you have any questions, 
                            please contact ${invitation.invited_by} or our support team.
                        </p>
                    </div>
                    
                    <div style="text-align: center; margin-top: 30px; padding: 20px;">
                        <p style="color: #9ca3af; font-size: 12px;">
                            Powered by PeakBooks - Professional Business Accounting Suite<br>
                            <a href="https://peakbooks.app" style="color: #4f46e5;">peakbooks.app</a>
                        </p>
                    </div>
                </div>
            </div>
        `;

        return this.sendBrandedEmail({
            to: invitation.email,
            subject: subject,
            body: htmlContent,
            fromName: 'PeakBooks Team'
        });
    }
}

export default EmailService;