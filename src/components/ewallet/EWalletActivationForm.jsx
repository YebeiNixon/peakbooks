import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Upload, FileText, CheckCircle, AlertCircle, Download } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { EWalletActivationRequest } from '@/api/entities';
import { User } from '@/api/entities';
import { CompanyProfile } from '@/api/entities';
import { UploadFile } from '@/api/integrations';

const BUSINESS_TYPES = {
    sole_proprietor: {
        label: 'Sole Proprietor',
        documents: [
            { key: 'national_id', label: 'National ID for the sole proprietor', required: true },
            { key: 'kra_pin_certificate', label: 'KRA Pin Certificate for the Sole Proprietor', required: true },
            { key: 'business_name_certificate', label: 'Business Name Certificate', required: true },
            { key: 'proof_of_address', label: 'Proof of Address (Utility bill / Tenancy Agreement / Council Certificate)', required: true },
            { key: 'bank_confirmation', label: 'Bank Confirmation Letter / Certified Statement / Cancelled Cheque', required: true },
            { key: 'application_form', label: 'Completed Application Form', required: true },
            { key: 'merchant_contract', label: 'Completed Merchant Contract', required: true }
        ],
        additionalInfo: ['Name of entity', 'Telephone Number', 'Email Address']
    },
    private_limited_company: {
        label: 'Private Limited Company',
        documents: [
            { key: 'certificate_of_incorporation', label: 'Certificate of Incorporation', required: true },
            { key: 'cr12_form', label: 'CR12 (not more than 3 months)', required: true },
            { key: 'company_pin_certificate', label: 'Company PIN Certificate', required: true },
            { key: 'resolution_to_open_account', label: 'Resolution to open the account', required: true },
            { key: 'tax_compliance_certificate', label: 'Tax Compliance Certificate', required: false },
            { key: 'proof_of_address', label: 'Proof of Address (Utility bill / Tenancy Agreement / Council Certificate)', required: true },
            { key: 'directors_documents', label: 'Directors national IDs / Passports / Alien IDs and KRA Pin Certificate', required: true },
            { key: 'bank_confirmation', label: 'Bank Confirmation Letter / Certified Statement / Cancelled Cheque', required: true },
            { key: 'application_form', label: 'Completed Application Form', required: true },
            { key: 'merchant_contract', label: 'Completed Merchant Contract', required: true }
        ]
    },
    partnership: {
        label: 'Partnership',
        documents: [
            { key: 'certificate_of_registration', label: 'Certificate of registration', required: true },
            { key: 'partnership_deed', label: 'Partnership deed', required: true },
            { key: 'kra_pin_certificate', label: 'KRA pin certificate or Tax-exempt Certificate', required: true },
            { key: 'partners_kyc', label: 'Partners/Signatories KYC (KRA pin Certificate and ID)', required: true },
            { key: 'proof_of_address', label: 'Proof of Address (Utility bill / Tenancy Agreement / Council Certificate)', required: true },
            { key: 'partners_resolution', label: 'Partner\'s Resolution to open the account', required: true },
            { key: 'bank_confirmation', label: 'Bank confirmation letter/Certified statement/Cancelled cheque', required: true },
            { key: 'application_form', label: 'Completed Application Form', required: true },
            { key: 'merchant_contract', label: 'Completed Merchant Contract', required: true }
        ]
    }
};

export default function EWalletActivationForm({ onComplete }) {
    const [formData, setFormData] = useState({
        entity_name: '',
        phone_number: '',
        email: '',
        business_type: '',
        documents: {}
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [uploadingFiles, setUploadingFiles] = useState({});
    const [adminForms, setAdminForms] = useState({
        application_form_template: null,
        merchant_contract_template: null
    });
    const { toast } = useToast();

    // Load admin-uploaded form templates
    React.useEffect(() => {
        // In a real implementation, you'd fetch these from admin settings
        // For now, we'll simulate the URLs
        setAdminForms({
            application_form_template: '/admin-forms/ewallet-application-form.pdf',
            merchant_contract_template: '/admin-forms/merchant-contract-template.pdf'
        });
    }, []);

    const handleFileUpload = async (documentKey, file) => {
        if (!file) return;

        setUploadingFiles(prev => ({ ...prev, [documentKey]: true }));
        
        try {
            const response = await UploadFile({ file });
            
            setFormData(prev => ({
                ...prev,
                documents: {
                    ...prev.documents,
                    [documentKey]: response.file_url
                }
            }));

            const businessType = BUSINESS_TYPES[formData.business_type];
            const document = businessType?.documents.find(d => d.key === documentKey);
            
            toast({
                title: 'Document Uploaded',
                description: `${document?.label || 'Document'} uploaded successfully.`
            });
        } catch (error) {
            console.error('Upload failed:', error);
            toast({
                title: 'Upload Failed',
                description: 'Failed to upload document. Please try again.',
                variant: 'destructive'
            });
        } finally {
            setUploadingFiles(prev => ({ ...prev, [documentKey]: false }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            const user = await User.me();
            const companyProfiles = await CompanyProfile.filter({ created_by: user.email });
            const companyProfile = companyProfiles[0];

            if (!companyProfile) {
                throw new Error('Company profile not found. Please complete your company setup first.');
            }

            if (!formData.business_type) {
                throw new Error('Please select a business type.');
            }

            // Check if all required documents are uploaded
            const businessType = BUSINESS_TYPES[formData.business_type];
            const missingDocs = businessType.documents
                .filter(doc => doc.required && !formData.documents[doc.key])
                .map(doc => doc.label);

            if (missingDocs.length > 0) {
                throw new Error(`Please upload the following required documents: ${missingDocs.join(', ')}`);
            }

            await EWalletActivationRequest.create({
                company_id: companyProfile.company_id,
                company_name: companyProfile.company_name,
                user_email: user.email,
                user_name: user.full_name,
                entity_name: formData.entity_name,
                phone_number: formData.phone_number,
                email: formData.email,
                business_type: formData.business_type,
                documents: formData.documents
            });

            toast({
                title: 'eWallet Activation Request Submitted',
                description: 'Your eWallet activation request has been submitted for review. You will be notified once approved.',
                duration: 5000
            });

            // Reset form
            setFormData({
                entity_name: '',
                phone_number: '',
                email: '',
                business_type: '',
                documents: {}
            });

            if (onComplete) onComplete();

        } catch (error) {
            console.error('Submission failed:', error);
            toast({
                title: 'Submission Failed',
                description: error.message || 'Failed to submit application. Please try again.',
                variant: 'destructive'
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const selectedBusinessType = BUSINESS_TYPES[formData.business_type];

    return (
        <Card className="neu-card max-w-4xl mx-auto">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <FileText className="w-6 h-6 text-neu-accent" />
                    eWallet Activation Request
                </CardTitle>
            </CardHeader>
            <CardContent>
                <Alert className="mb-6">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                        To activate eWallet for your business, please provide the required KYC documents below. 
                        Our team will review your application within 2-3 business days. Top-ups will be available via M-Pesa only.
                    </AlertDescription>
                </Alert>

                {/* Download Forms Section */}
                <div className="mb-6 p-4 neu-inset rounded-xl">
                    <h3 className="font-semibold mb-3">Required Forms (Download, Complete, and Upload)</h3>
                    <div className="flex flex-wrap gap-4">
                        <Button
                            variant="outline"
                            onClick={() => window.open(adminForms.application_form_template, '_blank')}
                            className="neu-button flex items-center gap-2"
                        >
                            <Download className="w-4 h-4" />
                            Download Application Form
                        </Button>
                        <Button
                            variant="outline"
                            onClick={() => window.open(adminForms.merchant_contract_template, '_blank')}
                            className="neu-button flex items-center gap-2"
                        >
                            <Download className="w-4 h-4" />
                            Download Merchant Contract
                        </Button>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Basic Information */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <Label htmlFor="entity_name">Entity/Business Name *</Label>
                            <Input
                                id="entity_name"
                                placeholder="Enter your business name"
                                value={formData.entity_name}
                                onChange={(e) => setFormData(prev => ({ ...prev, entity_name: e.target.value }))}
                                required
                            />
                        </div>

                        <div>
                            <Label htmlFor="phone">Contact Phone Number *</Label>
                            <Input
                                id="phone"
                                type="tel"
                                placeholder="+254 700 000 000"
                                value={formData.phone_number}
                                onChange={(e) => setFormData(prev => ({ ...prev, phone_number: e.target.value }))}
                                required
                            />
                        </div>

                        <div>
                            <Label htmlFor="email">Email Address *</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="business@example.com"
                                value={formData.email}
                                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                                required
                            />
                        </div>

                        <div>
                            <Label htmlFor="business_type">Business Type *</Label>
                            <Select
                                value={formData.business_type}
                                onValueChange={(value) => setFormData(prev => ({ ...prev, business_type: value, documents: {} }))}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select business type" />
                                </SelectTrigger>
                                <SelectContent>
                                    {Object.entries(BUSINESS_TYPES).map(([key, type]) => (
                                        <SelectItem key={key} value={key}>{type.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Document Upload Section */}
                    {selectedBusinessType && (
                        <div className="space-y-4">
                            <h3 className="text-lg font-semibold">Required Documents for {selectedBusinessType.label}</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {selectedBusinessType.documents.map((doc) => (
                                    <div key={doc.key} className="neu-inset p-4 rounded-xl">
                                        <div className="flex items-center justify-between mb-2">
                                            <Label className="text-sm font-medium">
                                                {doc.label} {doc.required && <span className="text-red-500">*</span>}
                                            </Label>
                                            {formData.documents[doc.key] && (
                                                <CheckCircle className="w-4 h-4 text-green-600" />
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Input
                                                type="file"
                                                accept=".pdf,.jpg,.jpeg,.png"
                                                onChange={(e) => handleFileUpload(doc.key, e.target.files[0])}
                                                disabled={uploadingFiles[doc.key]}
                                                className="flex-1"
                                            />
                                            {uploadingFiles[doc.key] && (
                                                <div className="animate-spin w-4 h-4 border-2 border-neu-accent border-t-transparent rounded-full" />
                                            )}
                                        </div>
                                        {formData.documents[doc.key] && (
                                            <p className="text-xs text-green-600 mt-1">✓ Document uploaded successfully</p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <Button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full neu-button-interactive"
                    >
                        {isSubmitting ? 'Submitting eWallet Activation Request...' : 'Submit eWallet Activation Request'}
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}