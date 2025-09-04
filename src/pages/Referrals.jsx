import React, { useState, useEffect } from 'react';
import { User } from '@/api/entities';
import { CompanyProfile } from '@/api/entities';
import { Referral } from '@/api/entities';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { Trophy, Gift, Users, Copy, Check, Share2 } from 'lucide-react';
import { motion } from 'framer-motion';

export default function ReferralsPage() {
    const [user, setUser] = useState(null);
    const [companyProfile, setCompanyProfile] = useState(null);
    const [referrals, setReferrals] = useState([]);
    const [referralLink, setReferralLink] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [copied, setCopied] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        const loadReferralData = async () => {
            setIsLoading(true);
            setError(null);
            try {
                const currentUser = await User.me();
                setUser(currentUser);

                const profiles = await CompanyProfile.filter({ created_by: currentUser.email });
                if (profiles.length > 0) {
                    const profile = profiles[0];
                    setCompanyProfile(profile);

                    if (profile.referral_code) {
                        const link = `${window.location.origin}${createPageUrl('Home')}?ref=${profile.referral_code}`;
                        setReferralLink(link);
                    }
                }

                const userReferrals = await Referral.filter({ referrer_user_id: currentUser.id });
                setReferrals(userReferrals);

            } catch (err) {
                console.error("Error loading referral data:", err);
                setError(`Error loading referral data: - ${err.message}`);
                toast({
                    title: "Error",
                    description: "Could not load your referral information. Please try again later.",
                    variant: "destructive",
                });
            } finally {
                setIsLoading(false);
            }
        };

        loadReferralData();
    }, [toast]);

    const handleCopy = () => {
        navigator.clipboard.writeText(referralLink);
        setCopied(true);
        toast({ title: "Copied!", description: "Referral link copied to clipboard." });
        setTimeout(() => setCopied(false), 2000);
    };
    
    const handleShare = async () => {
        if (navigator.share) {
            try {
                await navigator.share({
                    title: 'Join me on PeakBooks!',
                    text: `Sign up for PeakBooks using my link and manage your business finances with ease.`,
                    url: referralLink,
                });
                toast({ title: "Shared successfully!" });
            } catch (error) {
                toast({ title: "Share failed", description: "Could not share the link.", variant: "destructive" });
            }
        } else {
            handleCopy();
        }
    };

    const statusBadge = (status) => {
        switch (status) {
            case 'subscribed':
            case 'rewarded':
                return <Badge className="bg-green-100 text-green-800 neu-button border-0">Successful</Badge>;
            case 'signed_up':
                return <Badge className="bg-blue-100 text-blue-800 neu-button border-0">Signed Up</Badge>;
            default:
                return <Badge className="bg-yellow-100 text-yellow-800 neu-button border-0">Pending</Badge>;
        }
    };
    
    const totalEarnings = referrals.reduce((sum, ref) => {
        return ref.status === 'rewarded' ? sum + (ref.reward_amount || 0) : sum;
    }, 0);

    return (
        <div className="min-h-screen bg-neu-base p-6">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="neu-card p-8"
                >
                    <div className="flex flex-col md:flex-row items-center gap-6">
                        <div className="w-20 h-20 neu-button rounded-3xl flex items-center justify-center">
                            <Trophy className="w-10 h-10 text-neu-accent" />
                        </div>
                        <div>
                            <h1 className="text-4xl font-bold text-neu-text-primary">Referrals & Rewards</h1>
                            <p className="text-neu-text-secondary text-lg mt-2">
                                Invite friends to PeakBooks and earn rewards when they subscribe.
                            </p>
                        </div>
                    </div>
                </motion.div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Your Referral Link Section */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="lg:col-span-2 neu-card p-8"
                    >
                        <h2 className="text-2xl font-bold text-neu-text-primary mb-2">Share Your Link</h2>
                        <p className="text-neu-text-secondary mb-6">
                            Share your unique link with your network. For every friend who signs up and subscribes, you get a KES 500 reward!
                        </p>
                        <div className="flex flex-col sm:flex-row gap-4">
                            <div className="flex-1 relative neu-inset rounded-2xl">
                                <Input
                                    readOnly
                                    value={referralLink || 'Generating your link...'}
                                    className="pr-24 text-neu-text-primary bg-transparent border-none focus:ring-0 focus:ring-offset-0 h-14 text-base"
                                />
                                <Button
                                    onClick={handleCopy}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 neu-button-interactive h-10 w-10 p-0"
                                    size="icon"
                                >
                                    {copied ? <Check className="w-5 h-5 text-green-600" /> : <Copy className="w-5 h-5" />}
                                </Button>
                            </div>
                             <Button
                                onClick={handleShare}
                                className="neu-button-interactive h-14 px-6 rounded-2xl font-medium"
                                size="lg"
                            >
                                <Share2 className="w-5 h-5 mr-2" />
                                Share
                            </Button>
                        </div>
                    </motion.div>
                    
                    {/* Earnings Summary */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="neu-card p-8 flex flex-col justify-center items-center text-center"
                    >
                        <div className="w-16 h-16 neu-button rounded-full flex items-center justify-center mb-4">
                           <Gift className="w-8 h-8 text-green-600"/>
                        </div>
                        <p className="text-neu-text-secondary font-medium">Total Rewards Earned</p>
                        <p className="text-4xl font-bold text-neu-text-primary">
                            KES {totalEarnings.toLocaleString()}
                        </p>
                    </motion.div>
                </div>
                
                {/* How it works */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
                    <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 }} className="neu-card p-6">
                        <div className="w-12 h-12 neu-button rounded-full flex items-center justify-center mx-auto mb-4">
                           <Share2 className="w-6 h-6 text-neu-accent"/>
                        </div>
                        <h3 className="font-bold text-neu-text-primary">1. Share Your Link</h3>
                        <p className="text-sm text-neu-text-secondary">Send your unique referral link to your friends and colleagues.</p>
                    </motion.div>
                     <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4 }} className="neu-card p-6">
                        <div className="w-12 h-12 neu-button rounded-full flex items-center justify-center mx-auto mb-4">
                           <Users className="w-6 h-6 text-neu-accent"/>
                        </div>
                        <h3 className="font-bold text-neu-text-primary">2. They Sign Up</h3>
                        <p className="text-sm text-neu-text-secondary">They create a PeakBooks account and complete their company setup.</p>
                    </motion.div>
                     <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5 }} className="neu-card p-6">
                        <div className="w-12 h-12 neu-button rounded-full flex items-center justify-center mx-auto mb-4">
                           <Gift className="w-6 h-6 text-neu-accent"/>
                        </div>
                        <h3 className="font-bold text-neu-text-primary">3. You Get Rewarded</h3>
                        <p className="text-sm text-neu-text-secondary">When they subscribe to a paid plan, you receive KES 500.</p>
                    </motion.div>
                </div>

                {/* Referrals Table */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6 }}
                >
                    <Card className="neu-card">
                        <CardHeader>
                            <CardTitle>Your Referrals</CardTitle>
                            <CardDescription>Track the status of everyone you've invited.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="neu-inset rounded-2xl overflow-hidden">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="hover:bg-transparent border-b-0">
                                            <TableHead className="text-neu-text-secondary">Referred Email</TableHead>
                                            <TableHead className="text-neu-text-secondary">Status</TableHead>
                                            <TableHead className="text-neu-text-secondary text-right">Reward</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {isLoading ? (
                                            <TableRow><TableCell colSpan={3} className="text-center">Loading referrals...</TableCell></TableRow>
                                        ) : error ? (
                                             <TableRow><TableCell colSpan={3} className="text-center text-red-500">{error}</TableCell></TableRow>
                                        ) : referrals.length > 0 ? (
                                            referrals.map(referral => (
                                                <TableRow key={referral.id} className="border-t border-black/5 hover:bg-white/10">
                                                    <TableCell className="font-medium text-neu-text-primary">{referral.referred_email}</TableCell>
                                                    <TableCell>{statusBadge(referral.status)}</TableCell>
                                                    <TableCell className="text-right font-medium text-green-600">
                                                        {referral.status === 'rewarded' ? `KES ${referral.reward_amount}` : '-'}
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        ) : (
                                            <TableRow>
                                                <TableCell colSpan={3} className="text-center h-24 text-neu-text-secondary">
                                                    You haven't referred anyone yet. Share your link to get started!
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>
            </div>
        </div>
    );
}