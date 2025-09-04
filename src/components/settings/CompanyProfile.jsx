
import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, AlertCircle, UploadCloud, Image as ImageIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { countries } from '../utils/countries';
import { countryToCurrency, currencyNames, currencySymbols } from '../utils/currencyMapping';
import { UploadFile } from '@/api/integrations';
import { useToast } from '@/components/ui/use-toast';
import { Separator } from '@/components/ui/separator';
import { getCountryVATRate } from '@/api/functions';

export default function CompanyProfileSettings({ profile, onSave, isSaving }) {
    const [formData, setFormData] = useState(profile || {});
    const [isUploading, setIsUploading] = useState(false);
    const [isLoadingVATRate, setIsLoadingVATRate] = useState(false);
    const fileInputRef = useRef(null);
    const { toast } = useToast();

    useEffect(() => {
        setFormData(prev => ({
            ...prev,
            ...profile,
            country_of_operation: profile?.country_of_operation || 'KE',
            base_currency: profile?.base_currency || 'KES',
            vat_rate: profile?.vat_rate === undefined ? 16 : profile.vat_rate,
            auto_currency_conversion: true, // Always enable auto conversion
            currency_display_format: profile?.currency_display_format || 'symbol'
        }));
    }, [profile]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSelectChange = async (name, value) => {
        if (name === 'country_of_operation') {
            const country = countries.find(c => c.code === value);
            if (country) {
                const expectedCurrency = countryToCurrency[value] || 'USD';
                
                // Immediately update form data with new country and currency
                setFormData(prev => ({ 
                    ...prev, 
                    country_of_operation: value,
                    base_currency: expectedCurrency 
                }));
                
                // Fetch VAT rate using AI
                setIsLoadingVATRate(true);
                try {
                    const result = await getCountryVATRate({
                        country_name: country.name,
                        country_code: value
                    });
                    
                    if (result.data?.vat_rate !== undefined) {
                        setFormData(prev => ({ 
                            ...prev, 
                            vat_rate: result.data.vat_rate 
                        }));
                        toast({ 
                            title: "VAT Rate Updated", 
                            description: `Set to ${result.data.vat_rate}% for ${country.name}` 
                        });
                    } else {
                        setFormData(prev => ({ ...prev, vat_rate: 0 }));
                        toast({ 
                            title: "VAT Rate Not Found", 
                            description: `Could not auto-populate VAT rate for ${country.name}. Set to 0%. Please set manually.`, 
                            variant: "destructive" 
                        });
                    }
                } catch (error) {
                    console.error('Failed to get VAT rate:', error);
                    toast({ 
                        title: "VAT Rate Error", 
                        description: "Could not auto-update VAT rate. Please set manually.", 
                        variant: "destructive" 
                    });
                    setFormData(prev => ({ ...prev, vat_rate: 0 }));
                } finally {
                    setIsLoadingVATRate(false);
                }
            }
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleFileChange = async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        setIsUploading(true);
        try {
            const result = await UploadFile({ file });
            setFormData(prev => ({ ...prev, logo_url: result.file_url }));
            toast({ title: 'Success', description: 'Logo uploaded successfully.' });
        } catch (error) {
            console.error("Failed to upload logo:", error);
            toast({ variant: 'destructive', title: 'Upload Failed', description: 'Could not upload your logo.' });
        } finally {
            setIsUploading(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        // Ensure auto currency conversion is always enabled
        const dataToSave = {
            ...formData,
            auto_currency_conversion: true
        };
        onSave(dataToSave);
    };

    const isNewProfile = !profile?.id;
    const baseCurrency = formData.base_currency || 'KES';
    const currentCurrencyName = currencyNames[baseCurrency] || baseCurrency;
    const currentCurrencySymbol = currencySymbols[baseCurrency] || baseCurrency;

    return (
        <Card className="neu-card border-none">
            <CardHeader>
                <CardTitle>Company Profile</CardTitle>
                <CardDescription>
                    {isNewProfile
                        ? "Welcome to PeakBooks! Please set up your company profile to get started."
                        : "Update your company's information, branding, and default settings."
                    }
                </CardDescription>
            </CardHeader>
            <CardContent>
                {isNewProfile && (
                     <Alert className="mb-6 neu-inset border-amber-300 bg-amber-50">
                        <AlertCircle className="h-4 w-4 text-amber-600" />
                        <AlertTitle className="text-amber-700 font-semibold">Action Required</AlertTitle>
                        <AlertDescription className="text-amber-600">
                            Your company profile is the first step to unlocking all features of PeakBooks.
                        </AlertDescription>
                    </Alert>
                )}
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label htmlFor="company_name">Company Name</Label>
                            <Input
                                id="company_name"
                                name="company_name"
                                value={formData.company_name || ''}
                                onChange={handleChange}
                                required
                                className="neu-inset"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="email">Company Email</Label>
                            <Input
                                id="email"
                                name="email"
                                type="email"
                                value={formData.email || ''}
                                onChange={handleChange}
                                required
                                className="neu-inset"
                            />
                        </div>
                    </div>
                    
                    <div className="space-y-2">
                        <Label htmlFor="country_of_operation">Country of Operation</Label>
                        <Select 
                            value={formData.country_of_operation || ''} 
                            onValueChange={(value) => handleSelectChange('country_of_operation', value)}
                            disabled={isLoadingVATRate}
                        >
                            <SelectTrigger className="neu-inset">
                                <SelectValue placeholder="Select your country" />
                            </SelectTrigger>
                            <SelectContent>
                                {countries.map(country => (
                                    <SelectItem key={country.code} value={country.code}>
                                        {country.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <p className="text-xs text-neu-text-secondary">
                            This will automatically set your base currency and VAT rate for IFRS compliance.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                        <div className="space-y-2">
                            <Label htmlFor="base_currency">Base Currency</Label>
                            <Input
                                id="base_currency"
                                value={`${formData.base_currency || 'KES'} - ${currencyNames[formData.base_currency] || 'Kenyan Shilling'}`}
                                className="neu-inset bg-gray-50"
                                disabled
                            />
                            <p className="text-xs text-neu-text-secondary">
                                Auto-set based on your country of operation.
                            </p>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="vat_rate">VAT/Tax Rate (%)</Label>
                            <div className="relative">
                                <Input
                                    id="vat_rate"
                                    name="vat_rate"
                                    type="number"
                                    step="0.01"
                                    value={formData.vat_rate || ''}
                                    onChange={handleChange}
                                    className="neu-inset"
                                    placeholder="e.g., 16"
                                    disabled={isLoadingVATRate}
                                />
                                {isLoadingVATRate && (
                                    <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 animate-spin h-4 w-4 text-neu-text-secondary" />
                                )}
                            </div>
                            <p className="text-xs text-neu-text-secondary">Auto-populated based on your country. You can edit this rate.</p>
                        </div>
                    </div>

                    <Separator />
                    
                    <div className="space-y-3">
                        <Label>Currency Display Format</Label>
                        <p className="text-sm text-neu-text-secondary mb-3">
                            Choose how currencies appear throughout the application.
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <button 
                                type="button"
                                onClick={() => setFormData(prev => ({...prev, currency_display_format: 'symbol'}))}
                                className={`p-4 rounded-xl border-2 transition-all text-left ${
                                    formData.currency_display_format === 'symbol' 
                                        ? 'border-neu-accent bg-neu-accent bg-opacity-10' 
                                        : 'border-gray-200 neu-inset hover:border-neu-accent hover:border-opacity-50'
                                }`}
                            >
                                <div className="font-medium">Symbol</div>
                                <div className="text-sm text-neu-text-secondary mt-1">
                                    {currentCurrencySymbol} 1,000.00
                                </div>
                            </button>
                            <button 
                                type="button"
                                onClick={() => setFormData(prev => ({...prev, currency_display_format: 'code'}))}
                                className={`p-4 rounded-xl border-2 transition-all text-left ${
                                    formData.currency_display_format === 'code' 
                                        ? 'border-neu-accent bg-neu-accent bg-opacity-10' 
                                        : 'border-gray-200 neu-inset hover:border-neu-accent hover:border-opacity-50'
                                }`}
                            >
                                <div className="font-medium">Code</div>
                                <div className="text-sm text-neu-text-secondary mt-1">
                                    1,000.00 {baseCurrency}
                                </div>
                            </button>
                            <button
                                type="button"
                                onClick={() => setFormData(prev => ({...prev, currency_display_format: 'name'}))}
                                className={`p-4 rounded-xl border-2 transition-all text-left ${
                                    formData.currency_display_format === 'name' 
                                        ? 'border-neu-accent bg-neu-accent bg-opacity-10' 
                                        : 'border-gray-200 neu-inset hover:border-neu-accent hover:border-opacity-50'
                                }`}
                            >
                                <div className="font-medium">Full Name</div>
                                <div className="text-sm text-neu-text-secondary mt-1">
                                    1,000.00 {currentCurrencyName}
                                </div>
                            </button>
                        </div>
                    </div>

                    <Separator />

                    <div className="space-y-2">
                        <Label>Company Logo</Label>
                        <div className="flex items-center gap-4">
                            <div className="w-20 h-20 neu-inset rounded-lg flex items-center justify-center">
                                {isUploading ? <Loader2 className="animate-spin text-neu-text-secondary"/> : 
                                 formData.logo_url ? <img src={formData.logo_url} alt="Company Logo" className="object-contain h-full w-full rounded-lg" /> : <ImageIcon className="text-neu-text-secondary"/>
                                }
                            </div>
                            <Button type="button" variant="outline" className="neu-button" onClick={() => fileInputRef.current.click()} disabled={isUploading}>
                                <UploadCloud className="w-4 h-4 mr-2"/>
                                Upload Logo
                            </Button>
                            <Input type="file" ref={fileInputRef} className="hidden" onChange={handleFileChange} accept="image/png, image/jpeg, image/gif" />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                         <div>
                            <Label htmlFor="phone_number">Phone Number</Label>
                            <Input
                                id="phone_number"
                                name="phone_number"
                                value={formData.phone_number || ''}
                                onChange={handleChange}
                                className="neu-inset"
                            />
                        </div>
                        <div>
                            <Label htmlFor="kra_pin">Tax Number</Label>
                            <Input
                                id="kra_pin"
                                name="kra_pin"
                                value={formData.kra_pin || ''}
                                onChange={handleChange}
                                className="neu-inset"
                                placeholder="e.g., VAT ID, Tax Number, etc."
                            />
                        </div>
                    </div>
                    <div>
                        <Label htmlFor="address">Address</Label>
                        <Textarea
                            id="address"
                            name="address"
                            value={formData.address || ''}
                            onChange={handleChange}
                            className="neu-inset"
                        />
                    </div>
                    <div className="flex justify-end">
                        <Button type="submit" disabled={isSaving || isUploading || isLoadingVATRate} className="neu-button-interactive">
                            {(isSaving || isUploading || isLoadingVATRate) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {isNewProfile ? 'Create Profile' : 'Save Changes'}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
