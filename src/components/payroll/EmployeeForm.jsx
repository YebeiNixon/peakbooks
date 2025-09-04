
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { X, Save, Plus, Upload, Paperclip, Trash2, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { motion } from 'framer-motion';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// CRITICAL FIX: Correct the import paths for entities
import { UploadFile } from '@/api/integrations';
import { User } from '@/api/entities';
import { Branch } from '@/api/entities';
import { Employee } from '@/api/entities';

const DocumentUploader = ({ documents, onDocumentsChange }) => {
    // State to track which specific document is currently uploading
    const [uploadingIndex, setUploadingIndex] = useState(null);
    const { toast } = useToast();

    const handleAddDocument = () => {
        // Add a new empty document entry
        const newDoc = { name: '', url: '', uploaded_at: new Date().toISOString() };
        onDocumentsChange([...documents, newDoc]);
    };

    const handleRemoveDocument = (index) => {
        // Filter out the document at the given index
        const updated = documents.filter((_, i) => i !== index);
        onDocumentsChange(updated);
    };

    const handleDocumentChange = (index, field, value) => {
        // Update a specific field for a document at the given index
        const updated = documents.map((doc, i) =>
            i === index ? { ...doc, [field]: value } : doc
        );
        onDocumentsChange(updated);
    };

    const handleFileUpload = async (index, file) => {
        setUploadingIndex(index); // Set the index of the document being uploaded to show specific loader
        try {
            // Upload the file using the integration
            const { file_url } = await UploadFile({ file });
            // Update the document's URL and name (from file name)
            handleDocumentChange(index, 'url', file_url);
            handleDocumentChange(index, 'name', file.name);
            toast({ title: "Success", description: "Document uploaded successfully." });
        } catch (error) {
            console.error('Error uploading document:', error);
            toast({ title: "Error", description: "Failed to upload document.", variant: "destructive" });
        } finally {
            setUploadingIndex(null); // Reset uploading status
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <Label>Employee Documents</Label>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddDocument}
                    className="neu-button"
                >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Document
                </Button>
            </div>

            {/* Map over documents to render each document input section */}
            {documents.map((doc, index) => (
                <div key={index} className="neu-inset p-4 rounded-lg space-y-3">
                    <div className="flex justify-between items-start">
                        <Input
                            placeholder="Document name (e.g., National ID, Contract)"
                            value={doc.name}
                            onChange={(e) => handleDocumentChange(index, 'name', e.target.value)}
                            className="flex-1 neu-inset border-none mr-2"
                        />
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveDocument(index)}
                            className="text-red-600 hover:text-red-700"
                        >
                            <Trash2 className="w-4 h-4" />
                        </Button>
                    </div>

                    <div className="flex items-center gap-2">
                        <Input
                            type="file"
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleFileUpload(index, file);
                                e.target.value = null; // Clear file input after selection for re-uploading same file
                            }}
                            className="neu-inset border-none"
                            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                            disabled={uploadingIndex === index} // Disable input if this specific document is uploading
                        />
                        {doc.url && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => window.open(doc.url, '_blank')}
                                className="neu-button"
                            >
                                <Paperclip className="w-4 h-4" />
                            </Button>
                        )}
                    </div>

                    {/* Show loading indicator only for the document being uploaded */}
                    {uploadingIndex === index && (
                        <div className="flex items-center gap-2 text-sm text-neu-text-secondary">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Uploading...
                        </div>
                    )}
                </div>
            ))}

            {/* Message when no documents are uploaded */}
            {documents.length === 0 && (
                <div className="text-center py-6 neu-inset rounded-lg">
                    <Upload className="mx-auto h-8 w-8 text-neu-text-secondary mb-2" />
                    <p className="text-sm text-neu-text-secondary">No documents uploaded yet</p>
                </div>
            )}
        </div>
    );
};

// CRITICAL FIX: Add onClose prop, change onSuccess to onSave
export default function EmployeeForm({ employee, onSave, onClose, nextEmployeeId }) {
    const [formData, setFormData] = useState(
        employee || {
            employee_id: nextEmployeeId || '',
            full_name: '',
            email: '',
            phone: '',
            position: '',
            department: '',
            hire_date: new Date().toISOString().split('T')[0],
            basic_salary: 0,
            allowances: {
                house_allowance: 0,
                transport_allowance: 0,
            },
            bank_details: {
                bank_name: '',
                branch: '',
                account_name: '', // Added from outline
                account_number: ''
            },
            kra_pin: '',
            national_id: '',
            nhif_number: '',
            nssf_number: '',
            documents: [],
            is_active: true,
            branch_id: ''
        }
    );
    const [isSaving, setIsSaving] = useState(false); // Renamed from isLoading
    const [branches, setBranches] = useState([]);
    const { toast } = useToast();

    useEffect(() => {
        loadBranches();

        // CRITICAL FIX: Auto-generate employee ID if not provided for new employees
        // Only set if it's a new employee AND employee_id is not already set
        if (!employee?.employee_id && !formData.employee_id && nextEmployeeId) {
            setFormData(prev => ({ ...prev, employee_id: nextEmployeeId }));
        }
    }, [nextEmployeeId, employee?.employee_id, formData.employee_id]); // Dependencies to re-run effect if these change

    const loadBranches = async () => {
        try {
            const user = await User.me();
            if (user.company_id) {
                const companyBranches = await Branch.filter({ company_id: user.company_id });
                setBranches(companyBranches);

                // Set default branch if no branch is selected and branches are available
                // Only set if formData.branch_id is empty and there are branches
                if (!formData.branch_id && companyBranches.length > 0) {
                    const headOffice = companyBranches.find(b => b.is_head_office) || companyBranches[0];
                    setFormData(prev => ({ ...prev, branch_id: headOffice.id }));
                }
            }
        } catch (error) {
            console.error('Error loading branches:', error);
            toast({ title: "Error", description: "Failed to load branches.", variant: "destructive" });
        }
    };

    const handleBankChange = (e) => {
        const { id, value } = e.target;
        setFormData(prev => ({
            ...prev,
            bank_details: {
                ...prev.bank_details,
                [id]: value
            }
        }));
    };

    // Refactored handleSave to handleSubmit as per outline
    const handleSubmit = async (e) => {
        e.preventDefault(); // Prevent default form submission

        // Client-side validation for required fields
        if (!formData.full_name || !formData.employee_id || !formData.email) {
            toast({
                title: "Missing Information",
                description: "Please fill in employee name, ID, and email.",
                variant: "destructive"
            });
            return;
        }

        if (!formData.branch_id) {
            toast({
                title: "Branch Required",
                description: "Please select a branch for this employee.",
                variant: "destructive"
            });
            return;
        }

        setIsSaving(true); // Changed from isLoading
        try {
            const user = await User.me();
            if (!user?.company_id) { // Added validation from outline
                throw new Error("Cannot save employee without company information.");
            }

            const employeeData = {
                ...formData,
                company_id: user.company_id,
                basic_salary: parseFloat(formData.basic_salary) || 0, // Ensure basic_salary is a number
                allowances: formData.allowances || {}, // Ensure allowances is an object
                bank_details: formData.bank_details || {}, // Ensure bank_details is an object
                // Filter out documents that were added but not filled/uploaded (no name or url)
                documents: formData.documents.filter(doc => doc.name && doc.url),
            };

            if (employee?.id) {
                // If 'employee' prop exists, it's an update operation
                await Employee.update(employee.id, employeeData);
                toast({ title: "Employee Updated" }); // Updated toast message
            } else {
                // Otherwise, it's a new employee creation
                await Employee.create(employeeData);
                toast({ title: "Employee Created" }); // Updated toast message
            }

            onSave?.(); // Call the success callback, renamed from onSuccess
        } catch (error) {
            console.error('Error saving employee:', error);
            toast({
                title: "Error",
                description: `Failed to save employee: ${error.message || 'An unknown error occurred.'}`,
                variant: "destructive"
            });
        } finally {
            setIsSaving(false); // Changed from isLoading
        }
    };

    const handleDocumentsChange = (newDocs) => {
        setFormData({ ...formData, documents: newDocs });
    };

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
        >
            <Card className="neu-card w-full max-w-4xl max-h-[90vh] overflow-y-auto">
                <form onSubmit={handleSubmit}> {/* Wrapped Card content in a form */}
                    <CardHeader>
                        <div className="flex justify-between items-center">
                            <CardTitle className="text-xl font-bold text-neu-text-primary">
                                {employee ? 'Edit Employee' : 'Add New Employee'}
                            </CardTitle>
                            {/* CRITICAL FIX: Wire up onClose */}
                            <Button variant="ghost" onClick={onClose} className="neu-button rounded-full" type="button">
                                <X className="w-5 h-5" />
                            </Button>
                        </div>
                    </CardHeader>

                    <CardContent className="space-y-6">
                        {/* Employee ID and Branch Selection */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <Label htmlFor="employee_id">Employee ID</Label>
                                <Input
                                    id="employee_id"
                                    value={formData.employee_id}
                                    onChange={(e) => setFormData({...formData, employee_id: e.target.value})}
                                    className="neu-inset border-none"
                                    placeholder="Auto-generated"
                                />
                            </div>

                            <div>
                                <Label htmlFor="branch_id">Branch *</Label>
                                <Select value={formData.branch_id} onValueChange={(value) => setFormData({...formData, branch_id: value})}>
                                    <SelectTrigger className="neu-inset border-none">
                                        <SelectValue placeholder="Select branch" />
                                    </SelectTrigger>
                                    <SelectContent className="neu-card border-none">
                                        {branches.map(branch => (
                                            <SelectItem key={branch.id} value={branch.id}>
                                                {branch.branch_name} {branch.is_head_office && '(Head Office)'}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {/* Personal Information (Name, Email) */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <Label htmlFor="full_name">Full Name *</Label>
                                <Input
                                    id="full_name"
                                    value={formData.full_name}
                                    onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                                    className="neu-inset border-none"
                                />
                            </div>

                            <div>
                                <Label htmlFor="email">Email *</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                                    className="neu-inset border-none"
                                />
                            </div>
                        </div>

                        {/* Position and Department */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <Label htmlFor="position">Position</Label>
                                <Input
                                    id="position"
                                    value={formData.position}
                                    onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                                    className="neu-inset border-none"
                                />
                            </div>
                            <div>
                                <Label htmlFor="department">Department</Label>
                                <Input
                                    id="department"
                                    value={formData.department}
                                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                                    className="neu-inset border-none"
                                />
                            </div>
                        </div>

                        {/* Phone and Hire Date */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <Label htmlFor="phone">Phone</Label>
                                <Input
                                    id="phone"
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    className="neu-inset border-none"
                                />
                            </div>
                            <div>
                                <Label htmlFor="hire_date">Hire Date</Label>
                                <Input
                                    id="hire_date"
                                    type="date"
                                    value={formData.hire_date}
                                    onChange={(e) => setFormData({ ...formData, hire_date: e.target.value })}
                                    className="neu-inset border-none"
                                />
                            </div>
                        </div>

                        {/* KRA, National ID, NSSF, NHIF */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                             <div><Label>KRA PIN</Label><Input value={formData.kra_pin} onChange={e => setFormData({...formData, kra_pin: e.target.value})} className="neu-inset border-none" /></div>
                             <div><Label>National ID</Label><Input value={formData.national_id} onChange={e => setFormData({...formData, national_id: e.target.value})} className="neu-inset border-none" /></div>
                             <div><Label>NSSF No.</Label><Input value={formData.nssf_number} onChange={e => setFormData({...formData, nssf_number: e.target.value})} className="neu-inset border-none" /></div>
                             <div><Label>NHIF No.</Label><Input value={formData.nhif_number} onChange={e => setFormData({...formData, nhif_number: e.target.value})} className="neu-inset border-none" /></div>
                        </div>

                        {/* Salary & Banking Card (Modified to include account_name and use handleBankChange) */}
                        <Card className="neu-inset">
                            <CardHeader><CardTitle className="text-base text-neu-text-primary">Salary & Banking</CardTitle></CardHeader>
                            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-4">
                                     <div><Label>Basic Salary (Monthly)</Label><Input type="number" value={formData.basic_salary} onChange={(e) => setFormData({ ...formData, basic_salary: parseFloat(e.target.value) || 0 })} className="neu-inset border-none" /></div>
                                     <div><Label>House Allowance</Label><Input type="number" value={formData.allowances?.house_allowance || ''} onChange={(e) => setFormData({ ...formData, allowances: { ...formData.allowances, house_allowance: parseFloat(e.target.value) || 0 } })} className="neu-inset border-none" /></div>
                                     <div><Label>Transport Allowance</Label><Input type="number" value={formData.allowances?.transport_allowance || ''} onChange={(e) => setFormData({ ...formData, allowances: { ...formData.allowances, transport_allowance: parseFloat(e.target.value) || 0 } })} className="neu-inset border-none" /></div>
                                </div>
                                 <div className="space-y-4">
                                     {/* CRITICAL FIX: Add Bank Name, Branch, Account Name fields and use handleBankChange */}
                                     <div><Label htmlFor="bank_name">Bank Name</Label><Input id="bank_name" value={formData.bank_details?.bank_name || ''} onChange={handleBankChange} className="neu-inset border-none" /></div>
                                     <div><Label htmlFor="branch">Bank Branch</Label><Input id="branch" value={formData.bank_details?.branch || ''} onChange={handleBankChange} className="neu-inset border-none" /></div>
                                     <div><Label htmlFor="account_name">Account Name</Label><Input id="account_name" value={formData.bank_details?.account_name || ''} onChange={handleBankChange} className="neu-inset border-none" /></div>
                                     <div><Label htmlFor="account_number">Account Number</Label><Input id="account_number" value={formData.bank_details?.account_number || ''} onChange={handleBankChange} className="neu-inset border-none" /></div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Document Upload Section */}
                        <DocumentUploader
                            documents={formData.documents || []}
                            onDocumentsChange={handleDocumentsChange}
                        />
                    </CardContent>

                    <CardFooter className="flex justify-end gap-4">
                        <Button variant="outline" onClick={onClose} className="neu-button" type="button"> {/* Changed from onCancel to onClose, added type="button" */}
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isSaving} className="neu-button-interactive">
                            {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                            {employee ? 'Save Changes' : 'Create Employee'} {/* Updated button text */}
                        </Button>
                    </CardFooter>
                </form>
            </Card>
        </motion.div>
    );
}
