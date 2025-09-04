import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { DocumentStorage } from '@/api/entities';
import { UploadFile } from "@/api/integrations";
import { 
    Upload, 
    File, 
    FileText, 
    Image, 
    Download, 
    Eye, 
    Trash2, 
    Search, 
    Filter,
    Plus,
    Archive,
    Tag,
    Calendar
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';

export default function DocumentManager({ linkedEntityType, linkedEntityId, showAllDocuments = false }) {
    const [documents, setDocuments] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterType, setFilterType] = useState('all');
    const [isUploading, setIsUploading] = useState(false);
    
    const [uploadForm, setUploadForm] = useState({
        file: null,
        document_name: '',
        document_type: 'other',
        description: '',
        tags: []
    });

    const { toast } = useToast();

    const documentTypes = [
        { value: 'invoice', label: 'Invoice', icon: FileText },
        { value: 'receipt', label: 'Receipt', icon: FileText },
        { value: 'contract', label: 'Contract', icon: FileText },
        { value: 'certificate', label: 'Certificate', icon: FileText },
        { value: 'bank_statement', label: 'Bank Statement', icon: FileText },
        { value: 'tax_document', label: 'Tax Document', icon: FileText },
        { value: 'payslip', label: 'Payslip', icon: FileText },
        { value: 'purchase_order', label: 'Purchase Order', icon: FileText },
        { value: 'quotation', label: 'Quotation', icon: FileText },
        { value: 'other', label: 'Other', icon: File }
    ];

    const loadDocuments = useCallback(async () => {
        setIsLoading(true);
        try {
            let filter = {};
            
            if (!showAllDocuments && linkedEntityType && linkedEntityId) {
                filter = {
                    linked_entity_type: linkedEntityType,
                    linked_entity_id: linkedEntityId
                };
            }

            const docs = await DocumentStorage.filter(filter);
            setDocuments(docs.sort((a, b) => new Date(b.upload_date) - new Date(a.upload_date)));
        } catch (error) {
            console.error('Error loading documents:', error);
            toast({ title: "Error", description: "Failed to load documents.", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    }, [showAllDocuments, linkedEntityType, linkedEntityId, toast]);

    useEffect(() => {
        loadDocuments();
    }, [loadDocuments]);

    const handleFileSelect = (event) => {
        const file = event.target.files[0];
        if (file) {
            // Validate file size (max 10MB)
            if (file.size > 10 * 1024 * 1024) {
                toast({ title: "Error", description: "File size must be less than 10MB.", variant: "destructive" });
                return;
            }

            setUploadForm(prev => ({
                ...prev,
                file: file,
                document_name: file.name.split('.')[0] // Remove extension for default name
            }));
        }
    };

    const handleUpload = async () => {
        if (!uploadForm.file || !uploadForm.document_name.trim()) {
            toast({ title: "Error", description: "Please select a file and provide a document name.", variant: "destructive" });
            return;
        }

        setIsUploading(true);
        try {
            // Upload file to storage
            const uploadResult = await UploadFile({ file: uploadForm.file });
            
            if (!uploadResult.file_url) {
                throw new Error('File upload failed');
            }

            // Create document record
            const documentData = {
                document_name: uploadForm.document_name.trim(),
                document_type: uploadForm.document_type,
                file_url: uploadResult.file_url,
                file_size: uploadForm.file.size,
                file_extension: uploadForm.file.name.split('.').pop().toLowerCase(),
                description: uploadForm.description.trim(),
                tags: uploadForm.tags,
                upload_date: new Date().toISOString()
            };

            // Link to entity if specified
            if (linkedEntityType && linkedEntityId) {
                documentData.linked_entity_type = linkedEntityType;
                documentData.linked_entity_id = linkedEntityId;
            }

            await DocumentStorage.create(documentData);

            toast({ title: "Success", description: "Document uploaded successfully." });
            setShowUploadModal(false);
            setUploadForm({
                file: null,
                document_name: '',
                document_type: 'other',
                description: '',
                tags: []
            });
            loadDocuments();

        } catch (error) {
            console.error('Error uploading document:', error);
            toast({ title: "Error", description: "Failed to upload document.", variant: "destructive" });
        } finally {
            setIsUploading(false);
        }
    };

    const handleDelete = async (documentId) => {
        if (!window.confirm('Are you sure you want to delete this document?')) return;

        try {
            await DocumentStorage.delete(documentId);
            toast({ title: "Success", description: "Document deleted." });
            loadDocuments();
        } catch (error) {
            console.error('Error deleting document:', error);
            toast({ title: "Error", description: "Failed to delete document.", variant: "destructive" });
        }
    };

    const handleArchive = async (documentId) => {
        try {
            await DocumentStorage.update(documentId, { is_archived: true });
            toast({ title: "Success", description: "Document archived." });
            loadDocuments();
        } catch (error) {
            console.error('Error archiving document:', error);
            toast({ title: "Error", description: "Failed to archive document.", variant: "destructive" });
        }
    };

    const filteredDocuments = documents.filter(doc => {
        const matchesSearch = doc.document_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                             doc.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                             doc.tags?.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
        
        const matchesType = filterType === 'all' || doc.document_type === filterType;
        
        return matchesSearch && matchesType;
    });

    const getFileIcon = (extension) => {
        const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'];
        
        if (imageExtensions.includes(extension?.toLowerCase())) {
            return Image;
        }
        
        return FileText;
    };

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    return (
        <Card className="neu-card">
            <CardHeader>
                <div className="flex justify-between items-center">
                    <CardTitle className="flex items-center gap-2">
                        <File className="w-5 h-5" />
                        Document Manager
                    </CardTitle>
                    <Button onClick={() => setShowUploadModal(true)} className="neu-button-interactive">
                        <Plus className="w-4 h-4 mr-2" />
                        Upload Document
                    </Button>
                </div>
                
                {/* Search and Filter */}
                <div className="flex gap-4 mt-4">
                    <div className="flex-1 relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neu-text-secondary w-4 h-4" />
                        <Input
                            placeholder="Search documents..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10 neu-inset border-0"
                        />
                    </div>
                    <Select value={filterType} onValueChange={setFilterType}>
                        <SelectTrigger className="w-48 neu-button border-0">
                            <Filter className="w-4 h-4 mr-2" />
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="neu-card border-none">
                            <SelectItem value="all">All Types</SelectItem>
                            {documentTypes.map(type => (
                                <SelectItem key={type.value} value={type.value}>
                                    {type.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </CardHeader>
            
            <CardContent>
                <AnimatePresence>
                    {isLoading ? (
                        <div className="text-center py-8">Loading documents...</div>
                    ) : filteredDocuments.length === 0 ? (
                        <div className="text-center py-8 text-neu-text-secondary">
                            No documents found. Upload your first document to get started.
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Document</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead>Size</TableHead>
                                    <TableHead>Upload Date</TableHead>
                                    <TableHead>Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredDocuments.map(doc => {
                                    const IconComponent = getFileIcon(doc.file_extension);
                                    const typeInfo = documentTypes.find(t => t.value === doc.document_type) || documentTypes.find(t => t.value === 'other');
                                    
                                    return (
                                        <motion.tr
                                            key={doc.id}
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -20 }}
                                        >
                                            <TableCell>
                                                <div className="flex items-center gap-3">
                                                    <IconComponent className="w-5 h-5 text-neu-text-secondary" />
                                                    <div>
                                                        <p className="font-medium">{doc.document_name}</p>
                                                        {doc.description && (
                                                            <p className="text-sm text-neu-text-secondary">{doc.description}</p>
                                                        )}
                                                        {doc.tags && doc.tags.length > 0 && (
                                                            <div className="flex gap-1 mt-1">
                                                                {doc.tags.map((tag, idx) => (
                                                                    <Badge key={idx} variant="secondary" className="text-xs">
                                                                        <Tag className="w-2 h-2 mr-1" />
                                                                        {tag}
                                                                    </Badge>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge className="neu-button border-0">
                                                    {typeInfo.label}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-neu-text-secondary">
                                                {formatFileSize(doc.file_size)}
                                            </TableCell>
                                            <TableCell className="text-neu-text-secondary">
                                                <div className="flex items-center gap-1">
                                                    <Calendar className="w-3 h-3" />
                                                    {format(new Date(doc.upload_date), 'MMM dd, yyyy')}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => window.open(doc.file_url, '_blank')}
                                                        className="neu-button w-8 h-8"
                                                    >
                                                        <Eye className="w-4 h-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => {
                                                            const link = document.createElement('a');
                                                            link.href = doc.file_url;
                                                            link.download = doc.document_name;
                                                            link.click();
                                                        }}
                                                        className="neu-button w-8 h-8"
                                                    >
                                                        <Download className="w-4 h-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => handleArchive(doc.id)}
                                                        className="neu-button w-8 h-8"
                                                    >
                                                        <Archive className="w-4 h-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => handleDelete(doc.id)}
                                                        className="neu-button w-8 h-8 text-red-600 hover:text-red-700"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </motion.tr>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    )}
                </AnimatePresence>
            </CardContent>

            {/* Upload Modal */}
            <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
                <DialogContent className="neu-card border-none max-w-md">
                    <DialogHeader>
                        <DialogTitle>Upload Document</DialogTitle>
                    </DialogHeader>
                    
                    <div className="space-y-4">
                        <div>
                            <Label>File</Label>
                            <div className="mt-2">
                                <input
                                    type="file"
                                    onChange={handleFileSelect}
                                    accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.gif"
                                    className="w-full"
                                />
                                {uploadForm.file && (
                                    <p className="text-sm text-neu-text-secondary mt-1">
                                        Selected: {uploadForm.file.name} ({formatFileSize(uploadForm.file.size)})
                                    </p>
                                )}
                            </div>
                        </div>
                        
                        <div>
                            <Label>Document Name</Label>
                            <Input
                                value={uploadForm.document_name}
                                onChange={(e) => setUploadForm(prev => ({ ...prev, document_name: e.target.value }))}
                                placeholder="Enter document name"
                                className="neu-inset border-0 mt-1"
                            />
                        </div>
                        
                        <div>
                            <Label>Document Type</Label>
                            <Select 
                                value={uploadForm.document_type} 
                                onValueChange={(value) => setUploadForm(prev => ({ ...prev, document_type: value }))}
                            >
                                <SelectTrigger className="neu-button border-0 mt-1">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="neu-card border-none">
                                    {documentTypes.map(type => (
                                        <SelectItem key={type.value} value={type.value}>
                                            {type.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        
                        <div>
                            <Label>Description (Optional)</Label>
                            <Textarea
                                value={uploadForm.description}
                                onChange={(e) => setUploadForm(prev => ({ ...prev, description: e.target.value }))}
                                placeholder="Enter description"
                                className="neu-inset border-0 mt-1 h-20"
                            />
                        </div>
                        
                        <div className="flex justify-end gap-2">
                            <Button 
                                variant="outline" 
                                onClick={() => setShowUploadModal(false)}
                                className="neu-button"
                            >
                                Cancel
                            </Button>
                            <Button 
                                onClick={handleUpload} 
                                disabled={isUploading}
                                className="neu-button-interactive"
                            >
                                {isUploading ? (
                                    <>
                                        <Upload className="w-4 h-4 mr-2 animate-spin" />
                                        Uploading...
                                    </>
                                ) : (
                                    <>
                                        <Upload className="w-4 h-4 mr-2" />
                                        Upload
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </Card>
    );
}