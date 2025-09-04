import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { CompanyProfile } from "@/api/entities";
import { User } from "@/api/entities";
import { Target, Percent } from 'lucide-react';

export default function ProfitMarginSettings() {
    const [targetMargin, setTargetMargin] = useState(40); // Default 40%
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        loadCurrentSettings();
    }, []);

    const loadCurrentSettings = async () => {
        setIsLoading(true);
        try {
            const user = await User.me();
            const profiles = await CompanyProfile.filter({ created_by: user.email });
            
            if (profiles.length > 0) {
                const profile = profiles[0];
                setTargetMargin(profile.target_profit_margin || 40);
            }
        } catch (error) {
            console.error('Error loading profit margin settings:', error);
        }
        setIsLoading(false);
    };

    const handleSave = async () => {
        if (!targetMargin || targetMargin < 0 || targetMargin > 100) {
            toast({
                title: "Invalid Input",
                description: "Profit margin must be between 0% and 100%.",
                variant: "destructive"
            });
            return;
        }

        setIsSaving(true);
        try {
            const user = await User.me();
            const profiles = await CompanyProfile.filter({ created_by: user.email });
            
            if (profiles.length > 0) {
                await CompanyProfile.update(profiles[0].id, {
                    target_profit_margin: parseFloat(targetMargin)
                });

                toast({
                    title: "Settings Saved",
                    description: `Target profit margin set to ${targetMargin}%.`
                });
            } else {
                toast({
                    title: "Error",
                    description: "Company profile not found. Please complete your setup first.",
                    variant: "destructive"
                });
            }
        } catch (error) {
            console.error('Error saving profit margin:', error);
            toast({
                title: "Save Failed",
                description: "Could not save profit margin settings.",
                variant: "destructive"
            });
        }
        setIsSaving(false);
    };

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Target className="w-5 h-5 text-neu-accent" />
                    Target Profit Margin
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="profit-margin">Target Profit Margin (%)</Label>
                    <div className="relative">
                        <Input
                            id="profit-margin"
                            type="number"
                            min="0"
                            max="100"
                            step="0.1"
                            value={targetMargin}
                            onChange={(e) => setTargetMargin(e.target.value)}
                            className="neu-inset border-0 pr-10"
                            placeholder="40"
                            disabled={isLoading}
                        />
                        <Percent className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-neu-text-secondary" />
                    </div>
                    <p className="text-sm text-neu-text-secondary">
                        This margin will be used for pricing suggestions and profitability analysis.
                    </p>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-neu-text-secondary/20">
                    <div className="text-sm text-neu-text-secondary">
                        Current Setting: {targetMargin}%
                    </div>
                    <Button 
                        onClick={handleSave} 
                        disabled={isSaving || isLoading}
                        className="neu-button-interactive"
                    >
                        {isSaving ? 'Saving...' : 'Save Settings'}
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}