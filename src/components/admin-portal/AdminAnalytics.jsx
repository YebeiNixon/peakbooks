import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Subscription } from '@/api/entities';
import { Payment } from '@/api/entities';
import { CompanyProfile } from '@/api/entities'; // Import CompanyProfile
import RevenueChart from './RevenueChart';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

function CountrySignupsChart({ data }) {
    return (
        <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="signups" fill="#8884d8" name="Sign-ups" />
            </BarChart>
        </ResponsiveContainer>
    );
}

export default function AdminAnalytics() {
    const [stats, setStats] = useState({
        totalUsers: 0,
        activeSubscriptions: 0,
        trialUsers: 0,
        monthlyRecurringRevenue: 0,
    });
    const [countryData, setCountryData] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchAnalytics = async () => {
            setIsLoading(true);
            try {
                const subscriptions = await Subscription.list();
                const payments = await Payment.filter({ status: 'completed' });
                const profiles = await CompanyProfile.list(); // Fetch all company profiles

                // Calculate standard stats
                const activeSubs = subscriptions.filter(s => s.status === 'active').length;
                const trialSubs = subscriptions.filter(s => s.status === 'trial').length;
                const mrr = subscriptions
                    .filter(s => s.status === 'active')
                    .reduce((sum, s) => sum + (s.plan_price || 0), 0);

                setStats({
                    totalUsers: subscriptions.length,
                    activeSubscriptions: activeSubs,
                    trialUsers: trialSubs,
                    monthlyRecurringRevenue: mrr,
                });

                // Process country data
                const signupsByCountry = profiles.reduce((acc, profile) => {
                    const country = profile.country_of_operation || 'Unknown';
                    acc[country] = (acc[country] || 0) + 1;
                    return acc;
                }, {});

                const chartData = Object.entries(signupsByCountry)
                    .map(([name, signups]) => ({ name, signups }))
                    .sort((a, b) => b.signups - a.signups);

                setCountryData(chartData);

            } catch (error) {
                console.error("Failed to fetch admin analytics:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchAnalytics();
    }, []);

    if (isLoading) {
        return <p>Loading analytics...</p>;
    }

    return (
        <div className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader>
                        <CardTitle>Total Users</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalUsers}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Active Subscriptions</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.activeSubscriptions}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Trial Users</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.trialUsers}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Monthly Recurring Revenue</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            KES {stats.monthlyRecurringRevenue.toLocaleString()}
                        </div>
                    </CardContent>
                </Card>
            </div>
            
            <div className="grid gap-6 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Revenue Overview</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <RevenueChart />
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Sign-ups by Country</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <CountrySignupsChart data={countryData} />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}