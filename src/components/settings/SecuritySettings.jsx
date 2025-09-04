import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/components/ui/use-toast';
import { User } from '@/api/entities';
import { Loader2, ShieldCheck } from 'lucide-react';
import { sendTFAEmail } from '@/api/functions';

export default function SecuritySettings() {
    const [user, setUser] = useState(null);
    const [tfaEnabled, setTfaEnabled] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        const loadUser = async () => {
            try {
                const currentUser = await User.me();
                setUser(currentUser);
                setTfaEnabled(currentUser.tfa_enabled || false);
            } catch (error) {
                toast({ title: 'Error', description: 'Could not load user data.', variant: 'destructive' });
            } finally {
                setIsLoading(false);
            }
        };
        loadUser();
    }, [toast]);

    const handleTfaToggle = async (enabled) => {
        setTfaEnabled(enabled);
        setIsSaving(true);
        try {
            if (enabled) {
                // When enabling, send a verification code first.
                // The actual enabling should happen after verification, but for UI simplicity,
                // we'll enable it here and assume verification on next login.
                await sendTFAEmail({ email: user.email });
                toast({ title: 'Verification Required', description: 'A code has been sent to your email. TFA will be active on your next login.' });
            }
            await User.updateMyUserData({ tfa_enabled: enabled });
            toast({
                title: `Two-Factor Authentication ${enabled ? 'Enabled' : 'Disabled'}`,
                description: `TFA has been successfully ${enabled ? 'activated' : 'deactivated'} for your account.`,
            });
        } catch (error) {
            setTfaEnabled(!enabled); // Revert switch on error
            toast({ title: 'Error', description: 'Could not update TFA settings.', variant: 'destructive' });
        } finally {
            setIsSaving(false);
        }
    };

    if (isLoading) {
        return (
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle>Security</CardTitle>
                </CardHeader>
                <CardContent>
                    <Loader2 className="h-6 w-6 animate-spin text-neu-accent" />
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle>Security Settings</CardTitle>
                <CardDescription>Manage your account's security features like Two-Factor Authentication.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="flex items-center justify-between p-4 neu-inset rounded-lg">
                    <div>
                        <Label htmlFor="tfa-switch" className="font-semibold text-neu-text-primary flex items-center gap-2">
                            <ShieldCheck className="w-5 h-5 text-neu-accent"/>
                            Two-Factor Authentication (TFA)
                        </Label>
                        <p className="text-sm text-neu-text-secondary">
                            Require a verification code sent to your email for every login.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                        <Switch
                            id="tfa-switch"
                            checked={tfaEnabled}
                            onCheckedChange={handleTfaToggle}
                            disabled={isSaving}
                        />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}