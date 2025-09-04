import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Upload, Download, CheckCircle, AlertCircle, FileSpreadsheet } from 'lucide-react';
import { Item } from '@/api/entities';
import { User } from '@/api/entities';
import { useToast } from '@/components/ui/use-toast';
import * as XLSX from 'xlsx';

export default function BulkInventoryUploader({ onUploadComplete }) {
    const [file, setFile] = useState(null);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [results, setResults] = useState(null);
    const { toast } = useToast();

    const downloadTemplate = () => {
        const template = [
            {
                'Item Name': 'Sample Product 1',
                'Description': 'Product description',
                'Type': 'inventory', // or 'service'
                'Unit Price (KES)': 1500,
                'Cost Price (KES)': 1200,
                'Current Stock': 50,
                'Reorder Point': 10
            },
            {
                'Item Name': 'Sample Service 1',
                'Description': 'Service description',
                'Type': 'service',
                'Unit Price (KES)': 5000,
                'Cost Price (KES)': 0,
                'Current Stock': 0,
                'Reorder Point': 0
            }
        ];

        const ws = XLSX.utils.json_to_sheet(template);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Inventory Template');
        XLSX.writeFile(wb, 'inventory_template.xlsx');
    };

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile && (selectedFile.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || 
                           selectedFile.type === 'application/vnd.ms-excel')) {
            setFile(selectedFile);
            setResults(null);
        } else {
            toast({
                title: "Invalid File",
                description: "Please upload an Excel file (.xlsx or .xls)",
                variant: "destructive"
            });
        }
    };

    const processExcelFile = (file) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, { type: 'array' });
                    const sheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[sheetName];
                    const jsonData = XLSX.utils.sheet_to_json(worksheet);
                    resolve(jsonData);
                } catch (error) {
                    reject(error);
                }
            };
            reader.onerror = reject;
            reader.readAsArrayBuffer(file);
        });
    };

    const validateItem = (item, index) => {
        const errors = [];
        
        if (!item['Item Name']) {
            errors.push(`Row ${index + 2}: Item Name is required`);
        }
        
        if (!item['Unit Price (KES)'] || isNaN(parseFloat(item['Unit Price (KES)']))) {
            errors.push(`Row ${index + 2}: Valid Unit Price is required`);
        }
        
        if (item['Type'] && !['inventory', 'service'].includes(item['Type'].toLowerCase())) {
            errors.push(`Row ${index + 2}: Type must be 'inventory' or 'service'`);
        }
        
        return errors;
    };

    const handleUpload = async () => {
        if (!file) {
            toast({
                title: "No File Selected",
                description: "Please select an Excel file to upload.",
                variant: "destructive"
            });
            return;
        }

        setIsUploading(true);
        setUploadProgress(0);

        try {
            // Parse Excel file
            const data = await processExcelFile(file);
            setUploadProgress(25);

            if (!data || data.length === 0) {
                throw new Error('No data found in Excel file');
            }

            // Validate all items
            let allErrors = [];
            data.forEach((item, index) => {
                const errors = validateItem(item, index);
                allErrors = [...allErrors, ...errors];
            });

            if (allErrors.length > 0) {
                setResults({
                    success: false,
                    errors: allErrors,
                    successCount: 0,
                    totalCount: data.length
                });
                setIsUploading(false);
                return;
            }

            setUploadProgress(50);

            // Get user info
            const user = await User.me();
            
            // Process items in batches
            const successfulItems = [];
            const failedItems = [];
            
            for (let i = 0; i < data.length; i++) {
                try {
                    const rowData = data[i];
                    const itemData = {
                        company_id: user.company_id,
                        item_name: rowData['Item Name'],
                        description: rowData['Description'] || '',
                        unit_price: parseFloat(rowData['Unit Price (KES)']),
                        item_type: (rowData['Type'] || 'service').toLowerCase(),
                        cost_price: parseFloat(rowData['Cost Price (KES)']) || 0,
                        current_stock: parseInt(rowData['Current Stock']) || 0,
                        reorder_point: parseInt(rowData['Reorder Point']) || 0,
                        is_trackable: (rowData['Type'] || '').toLowerCase() === 'inventory'
                    };

                    await Item.create(itemData);
                    successfulItems.push(rowData['Item Name']);
                    
                    // Update progress
                    setUploadProgress(50 + ((i + 1) / data.length) * 50);
                } catch (error) {
                    console.error(`Error creating item ${data[i]['Item Name']}:`, error);
                    failedItems.push(`${data[i]['Item Name']}: ${error.message}`);
                }
            }

            setResults({
                success: successfulItems.length > 0,
                successCount: successfulItems.length,
                failedCount: failedItems.length,
                totalCount: data.length,
                errors: failedItems
            });

            if (successfulItems.length > 0) {
                toast({
                    title: "Upload Complete",
                    description: `Successfully uploaded ${successfulItems.length} items.`
                });
                
                if (onUploadComplete) {
                    onUploadComplete();
                }
            }

        } catch (error) {
            console.error('Error processing file:', error);
            toast({
                title: "Upload Failed",
                description: error.message || "Failed to process Excel file.",
                variant: "destructive"
            });
            setResults({
                success: false,
                errors: [error.message || "Failed to process Excel file"],
                successCount: 0,
                totalCount: 0
            });
        } finally {
            setIsUploading(false);
            setFile(null);
            // Reset file input
            const fileInput = document.getElementById('excel-upload');
            if (fileInput) fileInput.value = '';
        }
    };

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Upload className="w-5 h-5" />
                    Bulk Inventory Upload
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <Alert className="neu-inset">
                    <FileSpreadsheet className="h-4 w-4" />
                    <AlertDescription>
                        Upload multiple inventory items at once using an Excel file. Download the template below to get started.
                    </AlertDescription>
                </Alert>

                <div className="flex gap-4">
                    <Button 
                        onClick={downloadTemplate}
                        variant="outline"
                        className="neu-button"
                    >
                        <Download className="w-4 h-4 mr-2" />
                        Download Template
                    </Button>
                </div>

                <div className="space-y-4">
                    <div>
                        <Label htmlFor="excel-upload">Upload Excel File</Label>
                        <Input
                            id="excel-upload"
                            type="file"
                            onChange={handleFileChange}
                            accept=".xlsx,.xls"
                            className="neu-inset border-0"
                            disabled={isUploading}
                        />
                    </div>

                    {file && (
                        <Alert className="neu-button">
                            <CheckCircle className="h-4 w-4" />
                            <AlertDescription>
                                Selected file: {file.name}
                            </AlertDescription>
                        </Alert>
                    )}

                    <Button 
                        onClick={handleUpload}
                        disabled={!file || isUploading}
                        className="neu-button-interactive w-full"
                    >
                        {isUploading ? (
                            <>
                                <Upload className="w-4 h-4 mr-2 animate-spin" />
                                Uploading... {Math.round(uploadProgress)}%
                            </>
                        ) : (
                            <>
                                <Upload className="w-4 h-4 mr-2" />
                                Upload Items
                            </>
                        )}
                    </Button>

                    {isUploading && (
                        <Progress value={uploadProgress} className="w-full" />
                    )}
                </div>

                {results && (
                    <Alert className={results.success ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}>
                        {results.success ? (
                            <CheckCircle className="h-4 w-4 text-green-600" />
                        ) : (
                            <AlertCircle className="h-4 w-4 text-red-600" />
                        )}
                        <AlertDescription>
                            <div className="space-y-2">
                                <p className="font-medium">
                                    Upload Results: {results.successCount} successful, {results.failedCount || 0} failed out of {results.totalCount} items
                                </p>
                                
                                {results.errors && results.errors.length > 0 && (
                                    <div className="mt-2">
                                        <p className="text-sm font-medium text-red-600">Errors:</p>
                                        <ul className="text-xs text-red-600 list-disc list-inside max-h-32 overflow-y-auto">
                                            {results.errors.slice(0, 10).map((error, index) => (
                                                <li key={index}>{error}</li>
                                            ))}
                                            {results.errors.length > 10 && (
                                                <li>... and {results.errors.length - 10} more errors</li>
                                            )}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        </AlertDescription>
                    </Alert>
                )}
            </CardContent>
        </Card>
    );
}