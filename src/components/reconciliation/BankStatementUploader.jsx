import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { Upload, FileText, AlertCircle } from 'lucide-react';
import { ExtractDataFromUploadedFile, UploadFile } from "@/api/integrations";

export default function BankStatementUploader({ onStatementsUploaded }) {
    const [isUploading, setIsUploading] = useState(false);
    const [uploadedFile, setUploadedFile] = useState(null);
    const { toast } = useToast();

    const handleFileUpload = async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        setIsUploading(true);
        setUploadedFile(file);

        try {
            // Upload file first
            const { file_url } = await UploadFile({ file });

            // Define expected schema for bank statements
            const statementSchema = {
                type: "array",
                items: {
                    type: "object",
                    properties: {
                        date: { type: "string" },
                        description: { type: "string" },
                        reference: { type: "string" },
                        debit: { type: "number" },
                        credit: { type: "number" },
                        balance: { type: "number" }
                    },
                    required: ["date", "description"]
                }
            };

            // Extract data from the uploaded file
            const result = await ExtractDataFromUploadedFile({
                file_url,
                json_schema: statementSchema
            });

            if (result.status === 'success') {
                const statements = result.output.map(stmt => ({
                    date: stmt.date,
                    description: stmt.description,
                    reference: stmt.reference || '',
                    amount: (stmt.credit || 0) - (stmt.debit || 0),
                    balance: stmt.balance || 0,
                    isCredit: (stmt.credit || 0) > 0,
                    isMatched: false
                }));

                if (onStatementsUploaded) {
                    onStatementsUploaded(statements);
                }

                toast({
                    title: "Success",
                    description: `Successfully imported ${statements.length} bank statement entries.`
                });
            } else {
                throw new Error(result.details || 'Failed to extract data from file');
            }

        } catch (error) {
            console.error('Upload error:', error);
            toast({
                title: "Upload Failed",
                description: error.message || "Failed to process the bank statement file.",
                variant: "destructive"
            });
        } finally {
            setIsUploading(false);
            setUploadedFile(null);
        }
    };

    return (
        <Card className="neu-card mb-6">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-neu-accent" />
                    Upload Bank Statement
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex items-center gap-4 p-4 neu-inset rounded-2xl">
                    <AlertCircle className="w-5 h-5 text-blue-500" />
                    <div className="flex-1">
                        <p className="text-sm font-medium text-neu-text-primary">
                            Upload your bank statement for reconciliation
                        </p>
                        <p className="text-xs text-neu-text-secondary">
                            Supports CSV, Excel (.xlsx), and PDF formats.
                        </p>
                    </div>
                </div>

                <div>
                    <Input
                        type="file"
                        accept=".csv,.xlsx,.xls,.pdf"
                        onChange={handleFileUpload}
                        disabled={isUploading}
                        className="hidden"
                        id="statement-upload"
                    />
                    <Button
                        onClick={() => document.getElementById('statement-upload')?.click()}
                        disabled={isUploading}
                        className="neu-button-interactive w-full"
                    >
                        <Upload className="w-4 h-4 mr-2" />
                        {isUploading ? 'Processing...' : 'Upload Bank Statement'}
                    </Button>
                </div>

                {uploadedFile && (
                    <div className="text-sm text-neu-text-secondary">
                        Processing: {uploadedFile.name}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}