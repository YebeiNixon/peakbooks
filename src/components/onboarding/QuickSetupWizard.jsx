import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Check, Building, FileText, Settings, Rocket } from 'lucide-react';
import { CompanyProfile } from '@/api/entities';
import { Account } from '@/api/entities';
import { useToast } from "@/components/ui/use-toast";
import ChartOfAccountsService from '../services/ChartOfAccountsService';

const steps = [
    { id: 'welcome', title: 'Welcome to PeakBooks', icon: Rocket },
    { id: 'company', title: 'Company Details', icon: Building },
    { id: 'coa', title: 'Chart of Accounts', icon: FileText },
    { id: 'invoice', title: 'Invoice Customization', icon: Settings },
    { id: 'done', title: 'Setup Complete', icon: Check },
];

export default function QuickSetupWizard({ user, onComplete }) {
    const [currentStep, setCurrentStep] = useState(0);
    const [companyData, setCompanyData] = useState({ company_name: '', industry_sector: '' });
    const [invoiceData, setInvoiceData] = useState({ invoice_prefix: 'INV-', next_invoice_number: 1 });
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();

    const handleNext = () => setCurrentStep(prev => Math.min(prev + 1, steps.length - 1));
    const handlePrev = () => setCurrentStep(prev => Math.max(prev - 1, 0));

    const handleCompanyChange = (e) => {
        setCompanyData({ ...companyData, [e.target.name]: e.target.value });
    };
    
    const handleInvoiceChange = (e) => {
        const { name, value } = e.target;
        setInvoiceData({ ...invoiceData, [name]: name === 'next_invoice_number' ? parseInt(value) || 1 : value });
    };

    const finishSetup = async () => {
        setIsSaving(true);
        try {
            // 1. Create/Update Company Profile
            const profilePayload = {
                ...companyData,
                ...invoiceData,
                company_id: user.company_id
            };
            
            const existingProfiles = await CompanyProfile.filter({ company_id: user.company_id });
            if (existingProfiles.length > 0) {
                await CompanyProfile.update(existingProfiles[0].id, profilePayload);
            } else {
                 await CompanyProfile.create(profilePayload);
            }

            // 2. Setup Chart of Accounts
            const defaultCOA = ChartOfAccountsService.getKenyanCOA(user.company_id);
            await Account.bulkCreate(defaultCOA);
            
            toast({
                title: "Setup Complete!",
                description: "Your business is ready to go. Welcome to PeakBooks!",
            });

            handleNext(); // Move to 'Done' step
            setTimeout(onComplete, 2000); // Redirect after a short delay

        } catch (error) {
            console.error("Failed to complete setup:", error);
            toast({
                title: "Error",
                description: "Something went wrong during setup. Please try again.",
                variant: "destructive",
            });
        } finally {
            setIsSaving(false);
        }
    };

    const renderStepContent = () => {
        switch (steps[currentStep].id) {
            case 'welcome':
                return (
                    <div>
                        <h2 className="text-2xl font-bold text-neu-text-primary">Welcome, {user?.full_name}!</h2>
                        <p className="text-neu-text-secondary mt-2">Let's get your business set up in just a few minutes. This will help us tailor PeakBooks to your needs.</p>
                    </div>
                );
            case 'company':
                return (
                    <div>
                        <h2 className="text-xl font-bold text-neu-text-primary mb-4">Tell us about your business</h2>
                        <div className="space-y-4">
                            <Input name="company_name" value={companyData.company_name} onChange={handleCompanyChange} placeholder="Company Name" className="neu-inset" />
                            <Input name="industry_sector" value={companyData.industry_sector} onChange={handleCompanyChange} placeholder="Industry (e.g., Retail, Services)" className="neu-inset" />
                        </div>
                    </div>
                );
            case 'coa':
                 return (
                    <div>
                        <h2 className="text-xl font-bold text-neu-text-primary mb-4">Chart of Accounts (COA)</h2>
                        <p className="text-neu-text-secondary">We will set up a standard Kenyan Chart of Accounts for your business. This is crucial for IFRS compliance and proper financial reporting. You can customize this later in the Settings.</p>
                    </div>
                );
            case 'invoice':
                return (
                     <div>
                        <h2 className="text-xl font-bold text-neu-text-primary mb-4">Invoice Numbering</h2>
                         <p className="text-neu-text-secondary mb-4">Set your preferred format for invoice numbers.</p>
                        <div className="space-y-4">
                            <Input name="invoice_prefix" label="Invoice Prefix" value={invoiceData.invoice_prefix} onChange={handleInvoiceChange} placeholder="e.g., INV-" className="neu-inset" />
                            <Input name="next_invoice_number" label="Next Invoice Number" type="number" value={invoiceData.next_invoice_number} onChange={handleInvoiceChange} placeholder="e.g., 1" className="neu-inset" />
                        </div>
                    </div>
                );
            case 'done':
                 return (
                    <div className="text-center">
                        <Check className="w-16 h-16 text-green-500 mx-auto animate-pulse" />
                        <h2 className="text-2xl font-bold text-neu-text-primary mt-4">All Set!</h2>
                        <p className="text-neu-text-secondary">Redirecting you to your dashboard...</p>
                    </div>
                );
            default:
                return null;
        }
    };

    return (
        <Card className="w-full max-w-2xl neu-card">
            <CardHeader>
                <div className="flex justify-between items-center">
                    {steps.map((step, index) => (
                        <div key={step.id} className="flex items-center gap-2">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${currentStep >= index ? 'bg-neu-accent text-white' : 'bg-neu-inset text-neu-text-secondary'}`}>
                                {currentStep > index ? <Check/> : <step.icon className="w-4 h-4"/>}
                            </div>
                            <span className={`font-medium ${currentStep >= index ? 'text-neu-text-primary' : 'text-neu-text-secondary'}`}>{step.title}</span>
                        </div>
                    ))}
                </div>
            </CardHeader>
            <CardContent className="min-h-[250px] flex items-center justify-center">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={currentStep}
                        initial={{ opacity: 0, x: 50 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -50 }}
                        transition={{ duration: 0.3 }}
                        className="w-full"
                    >
                        {renderStepContent()}
                    </motion.div>
                </AnimatePresence>
            </CardContent>
            <div className="flex justify-between p-6">
                {currentStep > 0 && steps[currentStep].id !== 'done' ? (
                    <Button variant="outline" onClick={handlePrev} className="neu-button">Back</Button>
                ) : <div></div>}
                
                {steps[currentStep].id !== 'welcome' && steps[currentStep].id !== 'done' && (
                    <Button onClick={currentStep === steps.length - 2 ? finishSetup : handleNext} disabled={isSaving} className="neu-button-interactive">
                        {isSaving ? 'Saving...' : (currentStep === steps.length - 2 ? 'Finish Setup' : 'Next')}
                    </Button>
                )}
                 {steps[currentStep].id === 'welcome' && (
                    <Button onClick={handleNext} className="neu-button-interactive">Get Started</Button>
                )}
            </div>
        </Card>
    );
}