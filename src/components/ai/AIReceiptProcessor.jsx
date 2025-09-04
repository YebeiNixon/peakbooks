import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Camera, Upload, Loader2, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { UploadFile, ExtractDataFromUploadedFile } from '@/api/integrations';
import { Expense } from '@/api/entities';

export default function AIReceiptProcessor({ onExpenseCreated }) {
    const [isProcessing, setIsProcessing] = useState(false);
    const [extractedData, setExtractedData] = useState(null);
    const [stage, setStage] = useState('upload'); // upload, processing, review, complete
    const { toast } = useToast();

    const handleFileUpload = async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            toast({
                title: "Invalid File",
                description: "Please upload an image file (JPG, PNG, etc.)",
                variant: "destructive"
            });
            return;
        }

        setIsProcessing(true);
        setStage('processing');

        try {
            // Upload the file
            const uploadResult = await UploadFile({ file });
            
            // Extract data using AI
            const extractResult = await ExtractDataFromUploadedFile({
                file_url: uploadResult.file_url,
                json_schema: {
                    type: "object",
                    properties: {
                        vendor_name: { type: "string" },
                        amount: { type: "number" },
                        expense_date: { type: "string" },
                        description: { type: "string" },
                        category: { 
                            type: "string",
                            enum: ["transport", "utilities", "office_supplies", "marketing", "meals", "travel", "equipment", "software", "rent", "insurance", "professional_services", "cost_of_sales", "other"]
                        },
                        tax_amount: { type: "number" }
                    }
                }
            });

            if (extractResult.status === 'success') {
                setExtractedData({
                    ...extractResult.output,
                    receipt_url: uploadResult.file_url
                });
                setStage('review');
            } else {
                throw new Error(extractResult.details || 'Failed to extract data from receipt');
            }
        } catch (error) {
            console.error('Receipt processing error:', error);
            toast({
                title: "Processing Failed",
                description: error.message || "Failed to process receipt. Please try again.",
                variant: "destructive"
            });
            setStage('upload');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleExpenseCreate = async () => {
        if (!extractedData) return;

        setIsProcessing(true);
        try {
            const expenseData = {
                ...extractedData,
                status: 'paid',
                payment_method: 'cash'
            };

            const newExpense = await Expense.create(expenseData);
            
            toast({
                title: "Expense Created!",
                description: `Successfully created expense for ${extractedData.vendor_name}`,
                variant: "default"
            });

            setStage('complete');
            if (onExpenseCreated) {
                onExpenseCreated(newExpense);
            }

            // Reset after 3 seconds
            setTimeout(() => {
                setExtractedData(null);
                setStage('upload');
            }, 3000);

        } catch (error) {
            console.error('Expense creation error:', error);
            toast({
                title: "Creation Failed",
                description: "Failed to create expense. Please try again.",
                variant: "destructive"
            });
        } finally {
            setIsProcessing(false);
        }
    };

    const updateExtractedData = (field, value) => {
        setExtractedData(prev => ({ ...prev, [field]: value }));
    };

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-neu-accent" />
                    AI Receipt Processor
                </CardTitle>
            </CardHeader>
            <CardContent>
                {stage === 'upload' && (
                    <div className="space-y-4">
                        <div className="border-2 border-dashed border-neu-text-secondary/30 rounded-2xl p-8 text-center">
                            <Camera className="w-12 h-12 mx-auto text-neu-text-secondary mb-4" />
                            <h3 className="text-lg font-semibold text-neu-text-primary mb-2">
                                Snap & Extract
                            </h3>
                            <p className="text-neu-text-secondary mb-4">
                                Upload a receipt photo and AI will automatically extract all the details
                            </p>
                            <label htmlFor="receipt-upload">
                                <Button className="neu-button-interactive cursor-pointer">
                                    <Upload className="w-4 h-4 mr-2" />
                                    Upload Receipt
                                </Button>
                                <input
                                    id="receipt-upload"
                                    type="file"
                                    accept="image/*"
                                    onChange={handleFileUpload}
                                    className="hidden"
                                />
                            </label>
                        </div>
                    </div>
                )}

                {stage === 'processing' && (
                    <div className="text-center py-8">
                        <Loader2 className="w-12 h-12 animate-spin mx-auto text-neu-accent mb-4" />
                        <h3 className="text-lg font-semibold text-neu-text-primary mb-2">
                            AI Processing Receipt...
                        </h3>
                        <p className="text-neu-text-secondary">
                            Extracting vendor, amount, date, and category
                        </p>
                    </div>
                )}

                {stage === 'review' && extractedData && (
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 mb-4">
                            <CheckCircle2 className="w-5 h-5 text-green-600" />
                            <span className="text-green-600 font-medium">Data Extracted Successfully!</span>
                        </div>

                        <div className="grid gap-4">
                            <div>
                                <label className="text-sm font-medium text-neu-text-primary">Vendor Name</label>
                                <Input
                                    value={extractedData.vendor_name || ''}
                                    onChange={(e) => updateExtractedData('vendor_name', e.target.value)}
                                    className="neu-inset"
                                />
                            </div>
                            
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-sm font-medium text-neu-text-primary">Amount</label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        value={extractedData.amount || ''}
                                        onChange={(e) => updateExtractedData('amount', parseFloat(e.target.value))}
                                        className="neu-inset"
                                    />
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-neu-text-primary">Date</label>
                                    <Input
                                        type="date"
                                        value={extractedData.expense_date || ''}
                                        onChange={(e) => updateExtractedData('expense_date', e.target.value)}
                                        className="neu-inset"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="text-sm font-medium text-neu-text-primary">Category</label>
                                <Select
                                    value={extractedData.category}
                                    onValueChange={(value) => updateExtractedData('category', value)}
                                >
                                    <SelectTrigger className="neu-inset">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="transport">Transport</SelectItem>
                                        <SelectItem value="utilities">Utilities</SelectItem>
                                        <SelectItem value="office_supplies">Office Supplies</SelectItem>
                                        <SelectItem value="marketing">Marketing</SelectItem>
                                        <SelectItem value="meals">Meals</SelectItem>
                                        <SelectItem value="travel">Travel</SelectItem>
                                        <SelectItem value="equipment">Equipment</SelectItem>
                                        <SelectItem value="software">Software</SelectItem>
                                        <SelectItem value="rent">Rent</SelectItem>
                                        <SelectItem value="insurance">Insurance</SelectItem>
                                        <SelectItem value="professional_services">Professional Services</SelectItem>
                                        <SelectItem value="other">Other</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div>
                                <label className="text-sm font-medium text-neu-text-primary">Description</label>
                                <Textarea
                                    value={extractedData.description || ''}
                                    onChange={(e) => updateExtractedData('description', e.target.value)}
                                    className="neu-inset"
                                />
                            </div>
                        </div>

                        <div className="flex gap-3">
                            <Button
                                onClick={() => setStage('upload')}
                                variant="outline"
                                className="neu-button"
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={handleExpenseCreate}
                                disabled={isProcessing}
                                className="neu-button-interactive flex-1"
                            >
                                {isProcessing ? (
                                    <>
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        Creating...
                                    </>
                                ) : (
                                    'Create Expense'
                                )}
                            </Button>
                        </div>
                    </div>
                )}

                {stage === 'complete' && (
                    <div className="text-center py-8">
                        <CheckCircle2 className="w-16 h-16 mx-auto text-green-600 mb-4" />
                        <h3 className="text-lg font-semibold text-green-600 mb-2">
                            Expense Created Successfully!
                        </h3>
                        <p className="text-neu-text-secondary">
                            Ready to process another receipt
                        </p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}