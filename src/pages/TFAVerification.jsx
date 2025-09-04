import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { User } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, ShieldCheck, Mail } from 'lucide-react';
import { createPageUrl } from '@/utils';
import { sendTFAEmail } from '@/api/functions';

export default function TFAVerificationPage() {
    const [otp, setOtp] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isResending, setIsResending] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const { toast } = useToast();
    
    const email = location.state?.email;

    useEffect(() => {
        if (!email) {
            toast({
                title: 'Error',
                description: 'No user email provided for verification. Redirecting to login.',
                variant: 'destructive',
            });
            navigate(createPageUrl('Home'));
        }
    }, [email, navigate, toast]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const { success, error } = await User.verifyTFA({ otp });
            if (success) {
                toast({ title: 'Success', description: 'Verification successful. Welcome!' });
                // On success, the backend SDK should complete the login session.
                // We just need to redirect to the dashboard.
                navigate(createPageUrl('Dashboard'), { replace: true });
            } else {
                toast({ title: 'Verification Failed', description: error || 'Invalid or expired code.', variant: 'destructive' });
            }
        } catch (err) {
            toast({ title: 'Error', description: err.message || 'An unexpected error occurred.', variant: 'destructive' });
        }
        setIsLoading(false);
    };
    
    const handleResendCode = async () => {
        setIsResending(true);
        try {
            await sendTFAEmail({ email });
            toast({ title: 'Code Sent', description: 'A new verification code has been sent to your email.' });
        } catch (error) {
            toast({ title: 'Error', description: 'Failed to resend code. Please try again.', variant: 'destructive' });
        }
        setIsResending(false);
    };

    return (
        <div className="min-h-screen bg-neu-base flex items-center justify-center p-4">
            <Card className="neu-card max-w-md w-full">
                <CardHeader className="text-center">
                    <ShieldCheck className="mx-auto h-12 w-12 text-neu-accent" />
                    <CardTitle className="mt-4 text-2xl font-bold text-neu-text-primary">Two-Factor Authentication</CardTitle>
                    <CardDescription className="text-neu-text-secondary">
                        A verification code has been sent to <strong>{email}</strong>. Please enter it below.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-2">
                            <Input
                                id="otp"
                                type="text"
                                value={otp}
                                onChange={(e) => setOtp(e.target.value)}
                                placeholder="Enter 6-digit code"
                                required
                                className="text-center text-lg tracking-[0.5em] neu-inset"
                                maxLength="6"
                            />
                        </div>
                        <Button type="submit" disabled={isLoading || otp.length < 6} className="w-full neu-button-interactive">
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                            Verify & Sign In
                        </Button>
                    </form>
                    <div className="mt-6 text-center">
                        <Button variant="link" onClick={handleResendCode} disabled={isResending} className="text-neu-accent">
                            {isResending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}
                            Didn't receive a code? Resend
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}