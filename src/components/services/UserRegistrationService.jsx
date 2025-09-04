/**
 * Service for handling new user registration and onboarding flow.
 */
import { User } from '@/api/entities';
import { CompanyProfile } from '@/api/entities';
import EmailService from './EmailService'; // Use centralized email service

class UserRegistrationService {
    /**
     * Sends a welcome email to a new user.
     */
    async sendWelcomeEmail(user) {
        if (!user || !user.email) {
            console.error('sendWelcomeEmail: Invalid user object provided.');
            return { success: false, error: 'Invalid user data' };
        }

        const subject = "Welcome to PeakBooks!";
        const body = `
            <p>Hi ${user.full_name?.split(' ')[0] || ''},</p>
            <p>Welcome to PeakBooks! We're thrilled to have you on board.</p>
            <p>You can now log in to your account and start managing your business finances with ease.</p>
            <p>If you have any questions, feel free to visit our help center or contact our support team.</p>
            <br>
            <p>Best regards,</p>
            <p>The PeakBooks Team</p>
        `;

        return await EmailService.sendBrandedEmail({
            to: user.email,
            subject: subject,
            body: body,
            fromName: 'The PeakBooks Team' // Use a system sender name
        });
    }

    // ... other registration methods
}

export default new UserRegistrationService();