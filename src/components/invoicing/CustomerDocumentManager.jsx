
import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { UploadFile } from '@/api/integrations';
import { DocumentStorage } from '@/api/entities';
import { User } from '@/api/entities';
import { ArrowLeft, UploadCloud, FileText, Trash2, Loader2, Key } from 'lucide-react';

export default function CustomerDocumentManager({ customer, onBack }) {
    const [documents, setDocuments] = useState([]);
    const [isUploading, setIsUploading] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [fileToUpload, setFileToUpload] = useState(null);
    const { toast } = useToast();

    const fetchDocuments = useCallback(async () => {
        setIsLoading(true);
        try {
            const docs = await DocumentStorage.filter({
                linked_entity_type: 'Customer',
                linked_entity_id: customer.id
            });
            setDocuments(docs);
        } catch (error) {
            toast({ title: "Error", description: "Failed to load documents.", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    }, [customer, toast]); // Added toast to dependencies because it's used inside fetchDocuments

    useEffect(() => {
        if (customer) {
            fetchDocuments();
        }
    }, [customer, fetchDocuments]); // Added fetchDocuments to dependencies as it's now a memoized function

    const handleFileSelect = (e) => {
        if (e.target.files && e.target.files.length > 0) {
            setFileToUpload(e.target.files[0]);
        }
    };

    const handleUpload = async () => {
        if (!fileToUpload) return;
        setIsUploading(true);
        try {
            const user = await User.me();
            const { file_url } = await UploadFile({ file: fileToUpload });

            await DocumentStorage.create({
                company_id: user.company_id,
                document_name: fileToUpload.name,
                document_type: 'other', // Or derive from mime type
                file_url: file_url,
                file_size: fileToUpload.size,
                file_extension: fileToUpload.name.split('.').pop(),
                linked_entity_type: 'Customer',
                linked_entity_id: customer.id,
                uploaded_by: user.email,
                upload_date: new Date().toISOString()
            });

            toast({ title: "Success", description: "Document uploaded successfully." });
            setFileToUpload(null);
            fetchDocuments(); // Refresh list
        } catch (error) {
            toast({ title: "Upload Failed", description: error.message, variant: "destructive" });
        } finally {
            setIsUploading(false);
        }
    };

    const handleDelete = async (docId) => {
        if (window.confirm("Are you sure you want to delete this document?")) {
            try {
                await DocumentStorage.delete(docId);
                toast({ title: "Document Deleted" });
                fetchDocuments();
            } catch (error) {
                 toast({ title: "Delete Failed", description: error.message, variant: "destructive" });
            }
        }
    };

    return (
        <Card className="neu-card">
            <CardHeader>
                <Button variant="ghost" onClick={onBack} className="mb-4 -ml-4">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Customers
                </Button>
                <CardTitle>Manage Documents for {customer.customer_name}</CardTitle>
                <CardDescription>Upload and manage documents. Uploaded files will be accessible to the customer via their portal.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="mb-6 space-y-4 p-4 border rounded-lg neu-inset">
                    <h3 className="font-semibold">Upload New Document</h3>
                    <div className="flex gap-4">
                        <Input type="file" onChange={handleFileSelect} className="flex-grow" />
                        <Button onClick={handleUpload} disabled={!fileToUpload || isUploading}>
                            {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UploadCloud className="mr-2 h-4 w-4" />}
                            Upload
                        </Button>
                    </div>
                </div>

                <div className="space-y-3">
                    <h3 className="font-semibold">Uploaded Documents</h3>
                    {isLoading ? (
                        <p>Loading documents...</p>
                    ) : documents.length > 0 ? (
                        documents.map(doc => (
                            <div key={doc.id} className="flex items-center justify-between p-3 bg-white rounded-lg border">
                                <a href={doc.file_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-blue-600 hover:underline">
                                    <FileText className="h-5 w-5" />
                                    <span>{doc.document_name}</span>
                                </a>
                                <Button variant="ghost" size="icon" onClick={() => handleDelete(doc.id)} className="text-red-500 hover:text-red-700">
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        ))
                    ) : (
                        <p className="text-center text-gray-500 py-4">No documents uploaded for this customer.</p>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
