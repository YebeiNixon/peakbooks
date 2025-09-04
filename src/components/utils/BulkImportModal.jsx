import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/components/ui/use-toast";
import { UploadFile, ExtractDataFromUploadedFile } from "@/api/integrations";
import { Customer } from '@/api/entities';
import { Supplier } from '@/api/entities';
import { Item } from '@/api/entities';
import { Invoice } from '@/api/entities';
import { Expense } from '@/api/entities';
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle, Download, Users, Package, FileText, CreditCard } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function BulkImportModal({ open, onOpenChange, entityType, onImportComplete }) {
    const [uploadStep, setUploadStep] = useState('select'); // select, upload, preview, import, complete
    const [selectedFile, setSelectedFile] = useState(null);
    const [extractedData, setExtractedData] = useState([]);
    const [importProgress, setImportProgress] = useState(0);
    const [importResults, setImportResults] = useState({ success: 0, errors: 0, errorDetails: [] });
    const [isProcessing, setIsProcessing] = useState(false);
    const { toast } = useToast();

    const entityConfigs = {
        customers: {
            name: 'Customers',
            icon: Users,
            color: 'text-blue-600',
            entity: Customer,
            requiredFields: ['customer_name'],
            optionalFields: ['email', 'phone_number', 'address', 'contact_person', 'kra_pin'],
            schema: {
                type: "array",
                items: {
                    type: "object",
                    properties: {
                        customer_name: { type: "string" },
                        email: { type: "string" },
                        phone_number: { type: "string" },
                        address: { type: "string" },
                        contact_person: { type: "string" },
                        kra_pin: { type: "string" }
                    },
                    required: ["customer_name"]
                }
            }
        },
        suppliers: {
            name: 'Suppliers',
            icon: Users,
            color: 'text-green-600',
            entity: Supplier,
            requiredFields: ['supplier_name'],
            optionalFields: ['contact_person', 'contact_email', 'phone_number', 'address', 'kra_pin', 'category'],
            schema: {
                type: "array",
                items: {
                    type: "object",
                    properties: {
                        supplier_name: { type: "string" },
                        contact_person: { type: "string" },
                        contact_email: { type: "string" },
                        phone_number: { type: "string" },
                        address: { type: "string" },
                        kra_pin: { type: "string" },
                        category: { type: "string" }
                    },
                    required: ["supplier_name"]
                }
            }
        },
        items: {
            name: 'Items & Services',
            icon: Package,
            color: 'text-purple-600',
            entity: Item,
            requiredFields: ['item_name', 'unit_price'],
            optionalFields: ['description', 'item_type', 'cost_price', 'current_stock', 'reorder_point'],
            schema: {
                type: "array",
                items: {
                    type: "object",
                    properties: {
                        item_name: { type: "string" },
                        description: { type: "string" },
                        unit_price: { type: "number" },
                        item_type: { type: "string" },
                        cost_price: { type: "number" },
                        current_stock: { type: "number" },
                        reorder_point: { type: "number" }
                    },
                    required: ["item_name", "unit_price"]
                }
            }
        },
        invoices: {
            name: 'Invoices',
            icon: FileText,
            color: 'text-indigo-600',
            entity: Invoice,
            requiredFields: ['client_name', 'invoice_date', 'total_amount'],
            optionalFields: ['client_email', 'client_address', 'due_date', 'status', 'notes'],
            schema: {
                type: "array",
                items: {
                    type: "object",
                    properties: {
                        client_name: { type: "string" },
                        client_email: { type: "string" },
                        client_address: { type: "string" },
                        invoice_date: { type: "string" },
                        due_date: { type: "string" },
                        total_amount: { type: "number" },
                        status: { type: "string" },
                        notes: { type: "string" }
                    },
                    required: ["client_name", "invoice_date", "total_amount"]
                }
            }
        },
        expenses: {
            name: 'Expenses',
            icon: CreditCard,
            color: 'text-red-600',
            entity: Expense,
            requiredFields: ['description', 'amount', 'expense_date'],
            optionalFields: ['category', 'supplier_id', 'status'],
            schema: {
                type: "array",
                items: {
                    type: "object",
                    properties: {
                        description: { type: "string" },
                        amount: { type: "number" },
                        expense_date: { type: "string" },
                        category: { type: "string" },
                        supplier_id: { type: "string" },
                        status: { type: "string" }
                    },
                    required: ["description", "amount", "expense_date"]
                }
            }
        }
    };

    const currentConfig = entityConfigs[entityType];

    const handleFileSelect = (event) => {
        const file = event.target.files[0];
        if (file) {
            // Validate file type
            const allowedTypes = ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel', 'text/csv'];
            if (!allowedTypes.includes(file.type)) {
                toast({ title: "Error", description: "Please select a valid Excel (.xlsx, .xls) or CSV file.", variant: "destructive" });
                return;
            }

            setSelectedFile(file);
            setUploadStep('upload');
        }
    };

    const processFile = async () => {
        if (!selectedFile || !currentConfig) return;

        setIsProcessing(true);
        try {
            // Upload file first
            const uploadResult = await UploadFile({ file: selectedFile });
            
            if (!uploadResult.file_url) {
                throw new Error('Failed to upload file');
            }

            // Extract data using the schema
            const extractResult = await ExtractDataFromUploadedFile({
                file_url: uploadResult.file_url,
                json_schema: currentConfig.schema
            });

            if (extractResult.status === 'error') {
                throw new Error(extractResult.details || 'Failed to extract data from file');
            }

            const data = Array.isArray(extractResult.output) ? extractResult.output : [extractResult.output];
            setExtractedData(data);
            setUploadStep('preview');
            
            toast({ title: "Success", description: `Extracted ${data.length} records from file.` });

        } catch (error) {
            console.error('Error processing file:', error);
            toast({ title: "Error", description: error.message || "Failed to process file.", variant: "destructive" });
            setUploadStep('select');
        } finally {
            setIsProcessing(false);
        }
    };

    const performImport = async () => {
        if (!extractedData.length || !currentConfig) return;

        setIsProcessing(true);
        setUploadStep('import');
        setImportProgress(0);
        
        const results = { success: 0, errors: 0, errorDetails: [] };
        const batchSize = 10; // Process in batches to avoid overwhelming the API

        try {
            for (let i = 0; i < extractedData.length; i += batchSize) {
                const batch = extractedData.slice(i, i + batchSize);
                
                for (const record of batch) {
                    try {
                        // Add required company_id for entities that need it
                        if (currentConfig.entity === Customer || currentConfig.entity === Supplier || currentConfig.entity === Item || currentConfig.entity === Invoice || currentConfig.entity === Expense) {
                            // Will be populated automatically by RLS
                        }

                        await currentConfig.entity.create(record);
                        results.success++;
                    } catch (error) {
                        results.errors++;
                        results.errorDetails.push({
                            record: record,
                            error: error.message
                        });
                    }
                }

                // Update progress
                const progress = ((i + batch.length) / extractedData.length) * 100;
                setImportProgress(progress);
                
                // Small delay to prevent overwhelming the system
                await new Promise(resolve => setTimeout(resolve, 100));
            }

            setImportResults(results);
            setUploadStep('complete');
            
            if (results.success > 0) {
                toast({ 
                    title: "Import Complete", 
                    description: `Successfully imported ${results.success} ${currentConfig.name.toLowerCase()}${results.errors > 0 ? ` with ${results.errors} errors` : ''}.` 
                });
                onImportComplete?.();
            }

        } catch (error) {
            console.error('Import error:', error);
            toast({ title: "Error", description: "Import process failed.", variant: "destructive" });
        } finally {
            setIsProcessing(false);
        }
    };

    const resetModal = () => {
        setUploadStep('select');
        setSelectedFile(null);
        setExtractedData([]);
        setImportProgress(0);
        setImportResults({ success: 0, errors: 0, errorDetails: [] });
        setIsProcessing(false);
    };

    const downloadTemplate = () => {
        if (!currentConfig) return;
        
        // Create CSV template with headers
        const headers = [...currentConfig.requiredFields, ...currentConfig.optionalFields];
        const csvContent = headers.join(',') + '\n';
        
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${entityType}_template.csv`;
        link.click();
        window.URL.revokeObjectURL(url);
    };

    const IconComponent = currentConfig?.icon || Upload;

    return (
        <Dialog open={open} onOpenChange={(newOpen) => { if (!newOpen) resetModal(); onOpenChange(newOpen); }}>
            <DialogContent className="neu-card border-none max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <IconComponent className={`w-5 h-5 ${currentConfig?.color}`} />
                        Bulk Import {currentConfig?.name}
                    </DialogTitle>
                </DialogHeader>

                <AnimatePresence mode="wait">
                    {uploadStep === 'select' && (
                        <motion.div
                            key="select"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="space-y-6"
                        >
                            <Card className="neu-inset p-6">
                                <div className="text-center space-y-4">
                                    <FileSpreadsheet className="w-16 h-16 mx-auto text-neu-text-secondary" />
                                    <div>
                                        <h3 className="font-semibold text-lg">Import from Excel or CSV</h3>
                                        <p className="text-neu-text-secondary mt-2">
                                            Upload a file containing {currentConfig?.name.toLowerCase()} to import in bulk.
                                        </p>
                                    </div>
                                    
                                    <div className="space-y-3">
                                        <Button onClick={downloadTemplate} variant="outline" className="neu-button">
                                            <Download className="w-4 h-4 mr-2" />
                                            Download Template
                                        </Button>
                                        
                                        <div>
                                            <input
                                                type="file"
                                                accept=".xlsx,.xls,.csv"
                                                onChange={handleFileSelect}
                                                className="hidden"
                                                id="file-upload"
                                            />
                                            <label htmlFor="file-upload">
                                                <Button asChild className="neu-button-interactive cursor-pointer">
                                                    <span>
                                                        <Upload className="w-4 h-4 mr-2" />
                                                        Select File
                                                    </span>
                                                </Button>
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            </Card>

                            {/* Field Requirements */}
                            <Card className="neu-card p-4">
                                <h4 className="font-semibold mb-3">Required Fields</h4>
                                <div className="grid grid-cols-2 gap-2">
                                    {currentConfig?.requiredFields.map(field => (
                                        <Badge key={field} className="justify-start neu-button border-0">
                                            {field.replace('_', ' ').toUpperCase()}
                                        </Badge>
                                    ))}
                                </div>
                                
                                <h4 className="font-semibold mt-4 mb-3">Optional Fields</h4>
                                <div className="grid grid-cols-2 gap-2">
                                    {currentConfig?.optionalFields.map(field => (
                                        <Badge key={field} variant="secondary" className="justify-start">
                                            {field.replace('_', ' ').toUpperCase()}
                                        </Badge>
                                    ))}
                                </div>
                            </Card>
                        </motion.div>
                    )}

                    {uploadStep === 'upload' && (
                        <motion.div
                            key="upload"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="space-y-6"
                        >
                            <Card className="neu-inset p-6">
                                <div className="text-center space-y-4">
                                    <div className="w-16 h-16 mx-auto neu-button rounded-full flex items-center justify-center">
                                        <FileSpreadsheet className="w-8 h-8 text-neu-accent" />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-lg">File Selected</h3>
                                        <p className="text-neu-text-secondary">{selectedFile?.name}</p>
                                    </div>
                                    
                                    <div className="flex gap-3 justify-center">
                                        <Button variant="outline" onClick={() => setUploadStep('select')} className="neu-button">
                                            Change File
                                        </Button>
                                        <Button onClick={processFile} disabled={isProcessing} className="neu-button-interactive">
                                            {isProcessing ? 'Processing...' : 'Process File'}
                                        </Button>
                                    </div>
                                </div>
                            </Card>
                        </motion.div>
                    )}

                    {uploadStep === 'preview' && (
                        <motion.div
                            key="preview"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="space-y-6"
                        >
                            <div className="flex justify-between items-center">
                                <div>
                                    <h3 className="font-semibold text-lg">Preview Data</h3>
                                    <p className="text-neu-text-secondary">Found {extractedData.length} records</p>
                                </div>
                                <div className="flex gap-2">
                                    <Button variant="outline" onClick={() => setUploadStep('select')} className="neu-button">
                                        Start Over
                                    </Button>
                                    <Button onClick={performImport} className="neu-button-interactive">
                                        Import {extractedData.length} Records
                                    </Button>
                                </div>
                            </div>
                            
                            {/* Preview table (first 10 records) */}
                            <Card className="neu-inset">
                                <CardContent className="p-4">
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm">
                                            <thead>
                                                <tr className="border-b">
                                                    {Object.keys(extractedData[0] || {}).map(key => (
                                                        <th key={key} className="text-left p-2 font-medium">
                                                            {key.replace('_', ' ').toUpperCase()}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {extractedData.slice(0, 10).map((record, index) => (
                                                    <tr key={index} className="border-b">
                                                        {Object.values(record).map((value, i) => (
                                                            <td key={i} className="p-2">{String(value)}</td>
                                                        ))}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                        {extractedData.length > 10 && (
                                            <p className="text-center py-2 text-neu-text-secondary">
                                                ...and {extractedData.length - 10} more records
                                            </p>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        </motion.div>
                    )}

                    {uploadStep === 'import' && (
                        <motion.div
                            key="import"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="space-y-6"
                        >
                            <Card className="neu-inset p-6">
                                <div className="text-center space-y-4">
                                    <div className="w-16 h-16 mx-auto">
                                        <div className="animate-spin rounded-full h-16 w-16 border-4 border-neu-text-secondary border-t-neu-accent"></div>
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-lg">Importing Data</h3>
                                        <p className="text-neu-text-secondary">Please wait while we import your {currentConfig?.name.toLowerCase()}...</p>
                                    </div>
                                    
                                    <div className="w-full max-w-md mx-auto">
                                        <Progress value={importProgress} className="neu-inset" />
                                        <p className="text-sm text-neu-text-secondary mt-2">
                                            {Math.round(importProgress)}% Complete
                                        </p>
                                    </div>
                                </div>
                            </Card>
                        </motion.div>
                    )}

                    {uploadStep === 'complete' && (
                        <motion.div
                            key="complete"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="space-y-6"
                        >
                            <Card className="neu-inset p-6">
                                <div className="text-center space-y-4">
                                    <div className="w-16 h-16 mx-auto neu-button rounded-full flex items-center justify-center">
                                        {importResults.errors === 0 ? (
                                            <CheckCircle className="w-8 h-8 text-green-600" />
                                        ) : (
                                            <AlertCircle className="w-8 h-8 text-yellow-600" />
                                        )}
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-lg">Import Complete</h3>
                                        <p className="text-neu-text-secondary">
                                            Successfully imported {importResults.success} {currentConfig?.name.toLowerCase()}
                                            {importResults.errors > 0 && ` with ${importResults.errors} errors`}
                                        </p>
                                    </div>
                                    
                                    <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
                                        <div className="neu-card p-3 text-center">
                                            <p className="text-2xl font-bold text-green-600">{importResults.success}</p>
                                            <p className="text-sm text-neu-text-secondary">Successful</p>
                                        </div>
                                        <div className="neu-card p-3 text-center">
                                            <p className="text-2xl font-bold text-red-600">{importResults.errors}</p>
                                            <p className="text-sm text-neu-text-secondary">Errors</p>
                                        </div>
                                    </div>

                                    <Button onClick={() => onOpenChange(false)} className="neu-button-interactive">
                                        Close
                                    </Button>
                                </div>
                            </Card>

                            {/* Error Details */}
                            {importResults.errorDetails.length > 0 && (
                                <Card className="neu-card">
                                    <CardContent className="p-4">
                                        <h4 className="font-semibold mb-3 flex items-center gap-2">
                                            <AlertCircle className="w-4 h-4 text-red-600" />
                                            Import Errors
                                        </h4>
                                        <div className="space-y-2 max-h-48 overflow-y-auto">
                                            {importResults.errorDetails.map((error, index) => (
                                                <div key={index} className="text-sm p-2 neu-inset rounded">
                                                    <p className="font-medium text-red-600">{error.error}</p>
                                                    <p className="text-neu-text-secondary">
                                                        Record: {JSON.stringify(error.record)}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    </CardContent>
                                </Card>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </DialogContent>
        </Dialog>
    );
}