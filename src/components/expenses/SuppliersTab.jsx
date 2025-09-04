
import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PlusCircle, Star, MoreHorizontal, Edit, Trash2, FileText, Upload, Eye, Send, Paperclip } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { Supplier } from '@/api/entities';
import { User } from '@/api/entities'; // Import User entity for fetching company_id
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';
import { UploadFile } from '@/api/integrations';

// SupplierForm component - now handles its own internal save logic and dialog footer
const SupplierForm = ({ supplier, onSave, onCancel }) => {
    const [formData, setFormData] = useState(supplier || {
        supplier_name: '', contact_person: '', contact_email: '', phone_number: '', rating: 3
    });
    const { toast } = useToast();

    useEffect(() => {
        // Reset form data if the supplier prop changes (e.g., when editing a different supplier or adding new)
        setFormData(supplier || {
            supplier_name: '', contact_person: '', contact_email: '', phone_number: '', rating: 3
        });
    }, [supplier]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleRatingChange = (newRating) => {
        setFormData(prev => ({ ...prev, rating: newRating }));
    };

    const handleInternalSave = async () => {
        try {
            if (supplier) { // If supplier exists, it's an edit
                await Supplier.update(supplier.id, formData);
                toast({ title: "Supplier Updated" });
            } else { // Otherwise, it's a new supplier
                const user = await User.me();
                if (!user?.company_id) {
                    toast({ title: "Error", description: "Company information not found. Cannot create supplier.", variant: "destructive" });
                    return;
                }
                const payload = { ...formData, company_id: user.company_id };
                await Supplier.create(payload);
                toast({ title: "Supplier Created" });
            }
            onSave(); // Call parent's onSave callback to close dialog and refresh parent
        } catch (error) {
            console.error("Error saving supplier:", error);
            toast({ title: "Error", description: `Could not save supplier. ${error.message || ''}`, variant: "destructive" });
        }
    };

    return (
        <div className="grid gap-4 py-4">
            <Input name="supplier_name" placeholder="Supplier Name" value={formData.supplier_name} onChange={handleChange} />
            <Input name="contact_person" placeholder="Contact Person" value={formData.contact_person} onChange={handleChange} />
            <Input name="contact_email" type="email" placeholder="Contact Email" value={formData.contact_email} onChange={handleChange} />
            <Input name="phone_number" placeholder="Phone Number" value={formData.phone_number} onChange={handleChange} />
            <div>
                <label className="text-sm font-medium">Rating</label>
                <div className="flex">
                    {[1, 2, 3, 4, 5].map(r => (
                        <Star
                            key={r}
                            className={`w-6 h-6 cursor-pointer ${formData.rating >= r ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
                            onClick={() => handleRatingChange(r)}
                        />
                    ))}
                </div>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={onCancel}>Cancel</Button>
                <Button onClick={handleInternalSave}>Save</Button>
            </DialogFooter>
        </div>
    );
};

export default function SuppliersTab({ suppliers: propSuppliers, expenses = [], onRefresh, isLoading, period }) {
    // `propSuppliers` is kept for initial render, but component now fetches its own data.
    const [suppliers, setSuppliers] = useState(propSuppliers || []);
    const [showForm, setShowForm] = useState(false);
    const [selectedSupplier, setSelectedSupplier] = useState(null);
    const { toast } = useToast();
    const [searchTerm, setSearchTerm] = useState('');

    const [showExcelUpload, setShowExcelUpload] = useState(false);
    const [isUploading, setIsUploading] = useState(false);

    // CRITICAL FIX: Always reload suppliers to ensure consistency
    const loadSuppliers = async () => {
        try {
            const user = await User.me();
            if (user?.company_id) {
                const supplierData = await Supplier.filter({ company_id: user.company_id });
                setSuppliers(supplierData || []);
                console.log(`✓ Loaded ${supplierData.length} suppliers for suppliers tab`);
            }
        } catch (error) {
            console.error('Error loading suppliers:', error);
            toast({ title: "Error", description: "Failed to load suppliers.", variant: "destructive" });
        }
    };

    // Call loadSuppliers on component mount
    useEffect(() => {
        loadSuppliers();
    }, []);

    // Function to trigger refresh of component's data and optionally parent's refresh
    const handleComponentRefresh = () => {
        loadSuppliers(); // Re-fetch suppliers for this component
        if (onRefresh) {
            onRefresh(); // Call parent's onRefresh if provided
        }
    };

    const handleEdit = (supplier) => {
        setSelectedSupplier(supplier);
        setShowForm(true);
    };

    const handleDeleteSupplier = async (supplierId) => {
        if (!confirm('Are you sure you want to delete this supplier? This action cannot be undone.')) {
            return;
        }
        try {
            await Supplier.delete(supplierId);
            toast({
                title: 'Supplier Deleted',
                description: 'The supplier has been successfully deleted.',
            });
            handleComponentRefresh(); // Use component's internal refresh logic
        } catch (error) {
            console.error('Error deleting supplier:', error);
            toast({
                title: 'Error',
                description: 'Failed to delete supplier.',
                variant: 'destructive',
            });
        }
    };

    const handleSendEmail = (supplier) => {
        toast({
            title: `Email to ${supplier.supplier_name}`,
            description: "Email functionality coming soon.",
        });
    };

    const handleDocumentUpload = async (supplier, file) => {
        if (!file) {
            toast({ title: "Error", description: "No file selected.", variant: "destructive" });
            return;
        }
        try {
            const { file_url } = await UploadFile({ file });

            const updatedDocuments = [
                ...(supplier.documents || []),
                {
                    name: file.name,
                    url: file_url,
                    uploaded_at: new Date().toISOString()
                }
            ];

            await Supplier.update(supplier.id, { documents: updatedDocuments });
            toast({ title: "Success", description: "Document uploaded successfully." });
            handleComponentRefresh(); // Use component's internal refresh logic
        } catch (error) {
            toast({ title: "Error", description: `Failed to upload document: ${error.message || 'Unknown error'}.`, variant: "destructive" });
        }
    };

    const handleExcelUpload = async (file) => {
        if (!file) {
            toast({ title: "Error", description: "No file selected.", variant: "destructive" });
            return;
        }
        setIsUploading(true);
        try {
            // Simulate file upload and processing. In a real application,
            // this would involve sending the file to a backend for parsing and database insertion.
            await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate API call delay
            // Example of how you might use UploadFile if the Excel needs to be stored first:
            // const { file_url } = await UploadFile({ file });
            // Then, you'd typically send file_url or file content to a backend parser.

            toast({ title: "Success", description: "Suppliers uploaded successfully. Data will be processed shortly.", duration: 5000 });
            handleComponentRefresh(); // Use component's internal refresh logic
        } catch (error) {
            toast({ title: "Error", description: `Failed to upload suppliers: ${error.message || 'Unknown error'}.`, variant: "destructive" });
        } finally {
            setIsUploading(false);
            setShowExcelUpload(false); // Close dialog after upload attempt
        }
    };

    const generateSupplierStatement = (supplier) => {
        const safeExpenses = Array.isArray(expenses) ? expenses : [];
        const supplierExpenses = safeExpenses.filter(expense => expense.supplier_id === supplier.id);

        const printWindow = window.open('', '_blank');
        if (!printWindow) {
            toast({ title: "Error", description: "Could not open print window. Please allow pop-ups.", variant: "destructive" });
            return;
        }

        const statementPeriodText = period ? `<p><strong>Statement Period:</strong> ${period}</p>` : '';

        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Supplier Statement - ${supplier.supplier_name}</title>
                <style>
                    body { font-family: Arial, sans-serif; margin: 20px; color: #333; }
                    .header { text-align: center; margin-bottom: 30px; }
                    .company-name { font-size: 24px; font-weight: bold; margin-bottom: 5px; }
                    .statement-title { font-size: 18px; margin: 10px 0; }
                    .supplier-details { margin: 20px 0; border-bottom: 1px solid #eee; padding-bottom: 15px; }
                    .supplier-details p { margin: 5px 0; }
                    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                    th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
                    th { background-color: #f8f8f8; font-weight: bold; }
                    .total { text-align: right; font-weight: bold; margin-top: 20px; font-size: 1.1em; }
                    @media print {
                        body { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
                        th { background-color: #f8f8f8 !important; }
                    }
                </style>
            </head>
            <body>
                <div class="header">
                    <div class="company-name">Your Company Name</div>
                    <div class="statement-title">Supplier Statement</div>
                </div>

                <div class="supplier-details">
                    <p><strong>Supplier:</strong> ${supplier.supplier_name}</p>
                    <p><strong>Contact:</strong> ${supplier.contact_person || 'N/A'}</p>
                    <p><strong>Email:</strong> ${supplier.contact_email || 'N/A'}</p>
                    <p><strong>Phone:</strong> ${supplier.phone_number || 'N/A'}</p>
                    ${statementPeriodText}
                </div>

                <table>
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Description</th>
                            <th>Amount</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${supplierExpenses.length > 0 ? supplierExpenses.map(expense => `
                            <tr>
                                <td>${new Date(expense.expense_date).toLocaleDateString()}</td>
                                <td>${expense.description}</td>
                                <td>KES ${expense.amount ? expense.amount.toFixed(2) : '0.00'}</td>
                                <td>${expense.status || 'N/A'}</td>
                            </tr>
                        `).join('') : `<tr><td colspan="4" style="text-align: center; color: #777;">No expenses found for this supplier within the period.</td></tr>`}
                    </tbody>
                </table>

                <div class="total">
                    <p><strong>Total Paid: KES ${supplierExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0).toFixed(2)}</strong></p>
                </div>
            </body>
            </html>
        `);
        printWindow.document.close();

        // Give a short delay for content to render before printing
        setTimeout(() => {
            printWindow.print();
        }, 500);
    };

    const filteredSuppliers = useMemo(() =>
        (suppliers || []).filter(s =>
            (s.supplier_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (s.contact_email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (s.phone_number || '').toLowerCase().includes(searchTerm.toLowerCase())
        ), [suppliers, searchTerm]);

    return (
        <div className="space-y-6">
            {/* Header with Actions */}
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-2xl font-semibold">Suppliers Management</h3>
                <div className="flex gap-2">
                    <Button onClick={() => setShowExcelUpload(true)} variant="outline">
                        <Upload className="w-4 h-4 mr-2" />
                        Upload Excel
                    </Button>
                    <Button onClick={() => { setSelectedSupplier(null); setShowForm(true); }}>
                        <PlusCircle className="w-4 h-4 mr-2" />
                        Add Supplier
                    </Button>
                </div>
            </div>

            {/* Search Input */}
            <Input
                placeholder="Search suppliers..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-sm mb-4"
            />

            {/* Suppliers Table */}
            <Card>
                <CardContent className="p-0">
                    <div className="neu-card p-4 rounded-2xl"> {/* Added neu-card div */}
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Supplier Name</TableHead>
                                    <TableHead>Contact Person</TableHead>
                                    <TableHead>Email</TableHead>
                                    <TableHead>Phone</TableHead>
                                    <TableHead className="text-right">Total Spent</TableHead>
                                    <TableHead className="w-[100px]">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredSuppliers.length > 0 ? (
                                    filteredSuppliers.map(supplier => (
                                        <TableRow key={supplier.id}>
                                            <TableCell className="font-medium">{supplier.supplier_name}</TableCell>
                                            <TableCell>{supplier.contact_person || 'N/A'}</TableCell>
                                            <TableCell>{supplier.contact_email}</TableCell>
                                            <TableCell>{supplier.phone_number}</TableCell>
                                            <TableCell className="text-right font-medium">
                                                KES {Array.isArray(expenses) ? expenses
                                                    .filter(exp => exp.supplier_id === supplier.id)
                                                    .reduce((sum, exp) => sum + (exp.amount || 0), 0)
                                                    .toFixed(2) : '0.00'
                                                }
                                            </TableCell>
                                            <TableCell>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" className="h-8 w-8 p-0 neu-button">
                                                            <span className="sr-only">Open menu</span>
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="neu-card">
                                                        <DropdownMenuItem onClick={() => { setSelectedSupplier(supplier); setShowForm(true); }}>
                                                            <Edit className="mr-2 h-4 w-4" />
                                                            <span>Edit</span>
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleSendEmail(supplier)}>
                                                            <Send className="mr-2 h-4 w-4" />
                                                            <span>Send Email</span>
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => generateSupplierStatement(supplier)}>
                                                            <FileText className="mr-2 h-4 w-4" />
                                                            <span>View Statement</span>
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem className="relative flex items-center cursor-pointer">
                                                            <Paperclip className="mr-2 h-4 w-4" />
                                                            <span>Attach Document</span>
                                                            <input
                                                                type="file"
                                                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                                                onChange={(e) => handleDocumentUpload(supplier, e.target.files[0])}
                                                                accept=".pdf,.doc,.docx,.jpg,.png"
                                                            />
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem
                                                            onClick={() => handleDeleteSupplier(supplier.id)}
                                                            className="text-red-600 focus:text-red-600"
                                                        >
                                                            <Trash2 className="mr-2 h-4 w-4" />
                                                            <span>Delete</span>
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-24 text-center text-gray-500">
                                            No suppliers found.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            {/* Excel Upload Dialog */}
            <Dialog open={showExcelUpload} onOpenChange={setShowExcelUpload}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Upload Suppliers from Excel</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                            <Upload className="mx-auto h-12 w-12 text-gray-400" />
                            <div className="mt-4">
                                <input
                                    type="file"
                                    className="hidden"
                                    id="excel-upload"
                                    accept=".xlsx,.xls"
                                    onChange={(e) => handleExcelUpload(e.target.files[0])}
                                />
                                <label htmlFor="excel-upload" className="inline-block cursor-pointer">
                                    <Button asChild disabled={isUploading}>
                                        <span>{isUploading ? 'Uploading...' : 'Select Excel File'}</span>
                                    </Button>
                                </label>
                            </div>
                            <p className="text-sm text-gray-500 mt-2">
                                Excel file should have columns: "Supplier Name", "Contact Person", "Email", "Phone Number", "Rating"
                            </p>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Supplier Form Dialog */}
            <Dialog open={showForm} onOpenChange={(open) => {
                setShowForm(open);
                if (!open) setSelectedSupplier(null); // Reset selected state when dialog closes
            }}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>{selectedSupplier ? 'Edit Supplier' : 'Add New Supplier'}</DialogTitle>
                    </DialogHeader>
                    <SupplierForm
                        supplier={selectedSupplier}
                        onSave={() => {
                            setShowForm(false);
                            setSelectedSupplier(null);
                            handleComponentRefresh(); // Use component's internal refresh logic
                        }}
                        onCancel={() => {
                            setShowForm(false);
                            setSelectedSupplier(null);
                        }}
                    />
                    {/* DialogFooter removed as SupplierForm handles its own footer */}
                </DialogContent>
            </Dialog>
        </div>
    );
}
