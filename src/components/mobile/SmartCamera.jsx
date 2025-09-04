import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Camera, Upload, Loader2, UserPlus, Package, CreditCard, Eye, EyeOff } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { UploadFile, InvokeLLM } from '@/api/integrations';
import { Customer } from '@/api/entities';
import { Item } from '@/api/entities';

export default function SmartCamera({ onDataExtracted }) {
    const [isCapturing, setIsCapturing] = useState(false);
    const [capturedImage, setCapturedImage] = useState(null);
    const [extractedData, setExtractedData] = useState(null);
    const [detectionType, setDetectionType] = useState('auto'); // auto, business_card, price_tag, receipt
    const [isProcessing, setIsProcessing] = useState(false);
    const [showCamera, setShowCamera] = useState(false);
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const { toast } = useToast();

    const startCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ 
                video: { 
                    facingMode: 'environment', // Use back camera on mobile
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                } 
            });
            
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                setShowCamera(true);
            }
        } catch (error) {
            console.error('Error accessing camera:', error);
            toast({
                title: "Camera Access Failed",
                description: "Please allow camera access and try again",
                variant: "destructive"
            });
        }
    };

    const stopCamera = () => {
        if (videoRef.current && videoRef.current.srcObject) {
            const stream = videoRef.current.srcObject;
            stream.getTracks().forEach(track => track.stop());
        }
        setShowCamera(false);
    };

    const captureImage = () => {
        if (!videoRef.current || !canvasRef.current) return;

        const video = videoRef.current;
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0);

        canvas.toBlob(blob => {
            setCapturedImage(blob);
            processImage(blob);
        }, 'image/jpeg', 0.8);

        stopCamera();
    };

    const processImage = async (imageBlob) => {
        setIsProcessing(true);
        try {
            // Upload the image
            const uploadResult = await UploadFile({ file: imageBlob });
            
            // Determine what type of data to extract based on AI analysis
            let extractionPrompt = '';
            let jsonSchema = {};

            if (detectionType === 'auto') {
                // First, analyze what type of document/object this is
                const analysisPrompt = `
                Analyze this image and determine what type of business document or object it contains:
                - Business card
                - Price tag or product label
                - Receipt or invoice
                - Product/inventory item
                - Other business document

                Provide the most likely type and confidence level.
                `;

                const analysisResponse = await InvokeLLM({
                    prompt: analysisPrompt,
                    file_urls: [uploadResult.file_url],
                    response_json_schema: {
                        type: "object",
                        properties: {
                            document_type: { 
                                type: "string",
                                enum: ["business_card", "price_tag", "receipt", "product", "other"]
                            },
                            confidence: { type: "number" },
                            description: { type: "string" }
                        }
                    }
                });

                setDetectionType(analysisResponse.document_type);
                
                // Set extraction parameters based on detected type
                switch (analysisResponse.document_type) {
                    case 'business_card':
                        extractionPrompt = 'Extract contact information from this business card';
                        jsonSchema = {
                            type: "object",
                            properties: {
                                name: { type: "string" },
                                company: { type: "string" },
                                email: { type: "string" },
                                phone: { type: "string" },
                                address: { type: "string" },
                                title: { type: "string" }
                            }
                        };
                        break;
                    case 'price_tag':
                        extractionPrompt = 'Extract product and pricing information from this price tag';
                        jsonSchema = {
                            type: "object",
                            properties: {
                                product_name: { type: "string" },
                                price: { type: "number" },
                                sku: { type: "string" },
                                description: { type: "string" },
                                brand: { type: "string" }
                            }
                        };
                        break;
                    case 'receipt':
                        extractionPrompt = 'Extract expense information from this receipt';
                        jsonSchema = {
                            type: "object",
                            properties: {
                                vendor_name: { type: "string" },
                                amount: { type: "number" },
                                date: { type: "string" },
                                items: { type: "array", items: { type: "string" } },
                                tax_amount: { type: "number" }
                            }
                        };
                        break;
                    default:
                        extractionPrompt = 'Extract any relevant business information from this image';
                        jsonSchema = {
                            type: "object",
                            properties: {
                                description: { type: "string" },
                                relevant_data: { type: "object" }
                            }
                        };
                }
            }

            // Extract the actual data
            const extractionResponse = await InvokeLLM({
                prompt: extractionPrompt,
                file_urls: [uploadResult.file_url],
                response_json_schema: jsonSchema
            });

            setExtractedData({
                type: detectionType,
                data: extractionResponse,
                imageUrl: uploadResult.file_url
            });

        } catch (error) {
            console.error('Error processing image:', error);
            toast({
                title: "Processing Failed",
                description: "Failed to extract data from image. Please try again.",
                variant: "destructive"
            });
        } finally {
            setIsProcessing(false);
        }
    };

    const createCustomerFromCard = async (cardData) => {
        try {
            const customerData = {
                customer_name: cardData.name || cardData.company,
                contact_person: cardData.name,
                contact_email: cardData.email || '',
                phone_number: cardData.phone || '',
                address: cardData.address || ''
            };

            const newCustomer = await Customer.create(customerData);
            
            toast({
                title: "Customer Added!",
                description: `Added ${customerData.customer_name} to your customers`,
                variant: "default"
            });

            if (onDataExtracted) {
                onDataExtracted('customer', newCustomer);
            }
        } catch (error) {
            console.error('Error creating customer:', error);
            toast({
                title: "Creation Failed",
                description: "Failed to create customer. Please add manually.",
                variant: "destructive"
            });
        }
    };

    const createItemFromPrice = async (priceData) => {
        try {
            const itemData = {
                item_type: 'product',
                item_name: priceData.product_name,
                description: priceData.description || '',
                unit_price: priceData.price,
                unit_of_measurement: 'piece',
                is_trackable: true
            };

            const newItem = await Item.create(itemData);
            
            toast({
                title: "Item Added!",
                description: `Added ${itemData.item_name} to your inventory`,
                variant: "default"
            });

            if (onDataExtracted) {
                onDataExtracted('item', newItem);
            }
        } catch (error) {
            console.error('Error creating item:', error);
            toast({
                title: "Creation Failed",
                description: "Failed to create item. Please add manually.",
                variant: "destructive"
            });
        }
    };

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Camera className="w-5 h-5 text-neu-accent" />
                    Smart Camera Scanner
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {!showCamera && !extractedData && (
                    <div className="text-center space-y-4">
                        <div className="neu-inset rounded-2xl p-8">
                            <Camera className="w-16 h-16 mx-auto text-neu-text-secondary mb-4" />
                            <h3 className="text-lg font-semibold text-neu-text-primary mb-2">
                                Smart Business Scanner
                            </h3>
                            <p className="text-neu-text-secondary mb-4">
                                Point your camera at business cards, price tags, or receipts to automatically extract data
                            </p>
                        </div>
                        
                        <Button
                            onClick={startCamera}
                            className="neu-button-interactive w-full"
                        >
                            <Camera className="w-4 h-4 mr-2" />
                            Start Camera
                        </Button>
                        
                        <div className="neu-inset p-3 rounded-xl">
                            <p className="text-xs text-neu-text-secondary mb-2">Automatically detects:</p>
                            <div className="flex flex-wrap gap-2 justify-center">
                                <Badge className="bg-blue-100 text-blue-800">Business Cards</Badge>
                                <Badge className="bg-green-100 text-green-800">Price Tags</Badge>
                                <Badge className="bg-purple-100 text-purple-800">Receipts</Badge>
                            </div>
                        </div>
                    </div>
                )}

                {showCamera && (
                    <div className="space-y-4">
                        <div className="relative neu-inset rounded-2xl overflow-hidden">
                            <video
                                ref={videoRef}
                                autoPlay
                                playsInline
                                className="w-full h-64 object-cover"
                            />
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-48 h-32 border-2 border-white border-dashed rounded-lg opacity-50"></div>
                            </div>
                        </div>
                        
                        <div className="flex gap-2">
                            <Button
                                onClick={captureImage}
                                disabled={isProcessing}
                                className="flex-1 neu-button-interactive"
                            >
                                {isProcessing ? (
                                    <>
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        <Camera className="w-4 h-4 mr-2" />
                                        Capture & Extract
                                    </>
                                )}
                            </Button>
                            <Button
                                onClick={stopCamera}
                                variant="outline"
                                className="neu-button"
                            >
                                Cancel
                            </Button>
                        </div>
                    </div>
                )}

                {extractedData && (
                    <div className="space-y-4">
                        <div className="flex justify-between items-center">
                            <h4 className="font-medium text-neu-text-primary">Data Extracted</h4>
                            <Badge className="bg-green-100 text-green-800">
                                {extractedData.type.replace('_', ' ')}
                            </Badge>
                        </div>

                        <div className="neu-inset p-4 rounded-xl">
                            {extractedData.type === 'business_card' && (
                                <div className="space-y-3">
                                    {extractedData.data.name && (
                                        <div>
                                            <span className="text-xs text-neu-text-secondary">Name:</span>
                                            <p className="font-medium">{extractedData.data.name}</p>
                                        </div>
                                    )}
                                    {extractedData.data.company && (
                                        <div>
                                            <span className="text-xs text-neu-text-secondary">Company:</span>
                                            <p className="font-medium">{extractedData.data.company}</p>
                                        </div>
                                    )}
                                    {extractedData.data.email && (
                                        <div>
                                            <span className="text-xs text-neu-text-secondary">Email:</span>
                                            <p className="font-medium">{extractedData.data.email}</p>
                                        </div>
                                    )}
                                    {extractedData.data.phone && (
                                        <div>
                                            <span className="text-xs text-neu-text-secondary">Phone:</span>
                                            <p className="font-medium">{extractedData.data.phone}</p>
                                        </div>
                                    )}
                                    
                                    <Button
                                        onClick={() => createCustomerFromCard(extractedData.data)}
                                        className="w-full neu-button-interactive mt-4"
                                    >
                                        <UserPlus className="w-4 h-4 mr-2" />
                                        Add as Customer
                                    </Button>
                                </div>
                            )}

                            {extractedData.type === 'price_tag' && (
                                <div className="space-y-3">
                                    {extractedData.data.product_name && (
                                        <div>
                                            <span className="text-xs text-neu-text-secondary">Product:</span>
                                            <p className="font-medium">{extractedData.data.product_name}</p>
                                        </div>
                                    )}
                                    {extractedData.data.price && (
                                        <div>
                                            <span className="text-xs text-neu-text-secondary">Price:</span>
                                            <p className="font-medium">KES {extractedData.data.price.toLocaleString()}</p>
                                        </div>
                                    )}
                                    {extractedData.data.description && (
                                        <div>
                                            <span className="text-xs text-neu-text-secondary">Description:</span>
                                            <p className="font-medium">{extractedData.data.description}</p>
                                        </div>
                                    )}
                                    
                                    <Button
                                        onClick={() => createItemFromPrice(extractedData.data)}
                                        className="w-full neu-button-interactive mt-4"
                                    >
                                        <Package className="w-4 h-4 mr-2" />
                                        Add to Inventory
                                    </Button>
                                </div>
                            )}

                            {extractedData.type === 'receipt' && (
                                <div className="space-y-3">
                                    {extractedData.data.vendor_name && (
                                        <div>
                                            <span className="text-xs text-neu-text-secondary">Vendor:</span>
                                            <p className="font-medium">{extractedData.data.vendor_name}</p>
                                        </div>
                                    )}
                                    {extractedData.data.amount && (
                                        <div>
                                            <span className="text-xs text-neu-text-secondary">Amount:</span>
                                            <p className="font-medium">KES {extractedData.data.amount.toLocaleString()}</p>
                                        </div>
                                    )}
                                    {extractedData.data.date && (
                                        <div>
                                            <span className="text-xs text-neu-text-secondary">Date:</span>
                                            <p className="font-medium">{extractedData.data.date}</p>
                                        </div>
                                    )}
                                    
                                    <Button
                                        onClick={() => {
                                            // Navigate to expense creation with pre-filled data
                                            if (onDataExtracted) {
                                                onDataExtracted('expense', extractedData.data);
                                            }
                                        }}
                                        className="w-full neu-button-interactive mt-4"
                                    >
                                        <CreditCard className="w-4 h-4 mr-2" />
                                        Create Expense
                                    </Button>
                                </div>
                            )}
                        </div>

                        <Button
                            onClick={() => {
                                setExtractedData(null);
                                setCapturedImage(null);
                            }}
                            variant="outline"
                            className="w-full neu-button"
                        >
                            Scan Another
                        </Button>
                    </div>
                )}

                <canvas ref={canvasRef} className="hidden" />
            </CardContent>
        </Card>
    );
}