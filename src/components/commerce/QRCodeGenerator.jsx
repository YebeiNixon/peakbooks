import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { QrCode, Download, Share2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

export default function QRCodeGenerator({ store }) {
    const [amount, setAmount] = useState('');
    const [description, setDescription] = useState('');
    const [qrCodeUrl, setQrCodeUrl] = useState('');
    const { toast } = useToast();

    const generateQRCode = async () => {
        if (!amount || !description) {
            toast({
                title: "Missing Information",
                description: "Please enter both amount and description.",
                variant: "destructive"
            });
            return;
        }

        try {
            // In a real implementation, this would integrate with M-Pesa Lipa Na M-Pesa Online API
            // For now, we'll create a payment link QR code
            const paymentData = {
                businessName: store.store_name,
                amount: parseFloat(amount),
                description: description,
                businessNumber: store.contact_phone || "0000000" // Till or Paybill number
            };

            // Generate QR code URL (using a QR code service)
            const qrData = encodeURIComponent(JSON.stringify(paymentData));
            const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${qrData}`;
            
            setQrCodeUrl(qrUrl);
            
            toast({
                title: "QR Code Generated",
                description: "Customer can scan this code to pay via M-Pesa."
            });
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to generate QR code.",
                variant: "destructive"
            });
        }
    };

    const downloadQRCode = () => {
        if (!qrCodeUrl) return;
        
        const link = document.createElement('a');
        link.href = qrCodeUrl;
        link.download = `payment-qr-${description.replace(/\s+/g, '-')}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <Card className="neu-card max-w-md">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <QrCode className="w-5 h-5" />
                    Generate Payment QR Code
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <div>
                    <Label htmlFor="amount">Amount (KES)</Label>
                    <Input
                        id="amount"
                        type="number"
                        placeholder="Enter amount"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                    />
                </div>
                
                <div>
                    <Label htmlFor="description">Payment Description</Label>
                    <Input
                        id="description"
                        placeholder="e.g., Product purchase, Service fee"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                    />
                </div>

                <Button onClick={generateQRCode} className="w-full neu-button-interactive">
                    Generate QR Code
                </Button>

                {qrCodeUrl && (
                    <div className="space-y-3">
                        <div className="flex justify-center">
                            <img src={qrCodeUrl} alt="Payment QR Code" className="border rounded-lg" />
                        </div>
                        
                        <div className="flex gap-2">
                            <Button onClick={downloadQRCode} variant="outline" className="flex-1">
                                <Download className="w-4 h-4 mr-2" />
                                Download
                            </Button>
                            <Button 
                                onClick={() => {
                                    navigator.share?.({
                                        title: 'Payment QR Code',
                                        text: `Scan to pay KES ${amount} for ${description}`,
                                        url: qrCodeUrl
                                    }) || toast({ title: "Share", description: "QR Code ready to share!" });
                                }}
                                variant="outline" 
                                className="flex-1"
                            >
                                <Share2 className="w-4 h-4 mr-2" />
                                Share
                            </Button>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}