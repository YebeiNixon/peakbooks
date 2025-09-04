import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { QrCode, Link, CreditCard, Smartphone, Copy, Check } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

export default function DigitalPayments({ companyProfile }) {
    const [paymentLinkAmount, setPaymentLinkAmount] = useState('');
    const [paymentDescription, setPaymentDescription] = useState('');
    const [generatedLink, setGeneratedLink] = useState('');
    const [qrCodeData, setQrCodeData] = useState('');
    const [isCopied, setIsCopied] = useState(false);
    const { toast } = useToast();

    const generatePaymentLink = () => {
        if (!paymentLinkAmount || !paymentDescription) {
            toast({
                title: "Missing Information",
                description: "Please enter amount and description",
                variant: "destructive"
            });
            return;
        }

        // Generate a payment link (would integrate with actual payment gateway)
        const baseUrl = window.location.origin;
        const paymentId = `PAY_${Date.now()}`;
        const link = `${baseUrl}/pay/${paymentId}?amount=${paymentLinkAmount}&desc=${encodeURIComponent(paymentDescription)}&business=${encodeURIComponent(companyProfile?.company_name || 'Business')}`;
        
        setGeneratedLink(link);
        
        // Generate QR code data (in real implementation, would use QR library)
        setQrCodeData(link);
        
        toast({
            title: "Payment Link Generated!",
            description: "Share this link with your customers",
            variant: "default"
        });
    };

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text).then(() => {
            setIsCopied(true);
            toast({
                title: "Copied!",
                description: "Payment link copied to clipboard",
                variant: "default"
            });
            setTimeout(() => setIsCopied(false), 2000);
        });
    };

    const shareViaWhatsApp = () => {
        if (!generatedLink) return;
        
        const message = `Hi! Please use this secure payment link to complete your payment of KES ${paymentLinkAmount.toLocaleString()} for ${paymentDescription}: ${generatedLink}`;
        const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
        window.open(whatsappUrl, '_blank');
    };

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-neu-accent" />
                    Digital Payment Gateway
                </CardTitle>
            </CardHeader>
            <CardContent>
                <Tabs defaultValue="payment-links" className="w-full">
                    <TabsList className="grid w-full grid-cols-3 neu-inset rounded-2xl p-1">
                        <TabsTrigger value="payment-links" className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all">
                            <Link className="w-4 h-4 mr-2" />
                            Payment Links
                        </TabsTrigger>
                        <TabsTrigger value="qr-codes" className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all">
                            <QrCode className="w-4 h-4 mr-2" />
                            QR Codes
                        </TabsTrigger>
                        <TabsTrigger value="embedded" className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all">
                            <Smartphone className="w-4 h-4 mr-2" />
                            Embedded Checkout
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="payment-links" className="mt-6 space-y-4">
                        <div className="neu-inset p-4 rounded-xl">
                            <h4 className="font-medium text-neu-text-primary mb-3">
                                Create Payment Link
                            </h4>
                            <div className="space-y-4">
                                <div>
                                    <label className="text-sm font-medium text-neu-text-primary">
                                        Amount (KES)
                                    </label>
                                    <Input
                                        type="number"
                                        value={paymentLinkAmount}
                                        onChange={(e) => setPaymentLinkAmount(e.target.value)}
                                        placeholder="Enter amount"
                                        className="neu-inset mt-1"
                                    />
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-neu-text-primary">
                                        Description
                                    </label>
                                    <Input
                                        value={paymentDescription}
                                        onChange={(e) => setPaymentDescription(e.target.value)}
                                        placeholder="What is this payment for?"
                                        className="neu-inset mt-1"
                                    />
                                </div>
                                <Button
                                    onClick={generatePaymentLink}
                                    className="w-full neu-button-interactive"
                                >
                                    <Link className="w-4 h-4 mr-2" />
                                    Generate Payment Link
                                </Button>
                            </div>
                        </div>

                        {generatedLink && (
                            <div className="neu-inset p-4 rounded-xl">
                                <h4 className="font-medium text-neu-text-primary mb-3">
                                    Your Payment Link
                                </h4>
                                <div className="neu-button p-3 rounded-lg mb-3">
                                    <p className="text-sm text-neu-text-secondary break-all">
                                        {generatedLink}
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <Button
                                        onClick={() => copyToClipboard(generatedLink)}
                                        variant="outline"
                                        size="sm"
                                        className="neu-button"
                                    >
                                        {isCopied ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
                                        {isCopied ? 'Copied!' : 'Copy Link'}
                                    </Button>
                                    <Button
                                        onClick={shareViaWhatsApp}
                                        size="sm"
                                        className="neu-button-interactive"
                                    >
                                        <Smartphone className="w-4 h-4 mr-2" />
                                        Share via WhatsApp
                                    </Button>
                                </div>
                            </div>
                        )}
                    </TabsContent>

                    <TabsContent value="qr-codes" className="mt-6">
                        <div className="neu-inset p-4 rounded-xl text-center">
                            <QrCode className="w-24 h-24 mx-auto text-neu-text-secondary mb-4" />
                            <h4 className="font-medium text-neu-text-primary mb-2">
                                Dynamic QR Codes
                            </h4>
                            <p className="text-sm text-neu-text-secondary mb-4">
                                Generate QR codes for instant payments. Customers can scan with their phone to pay directly.
                            </p>
                            
                            {qrCodeData && (
                                <div className="neu-button p-4 rounded-xl mb-4">
                                    <div className="text-xs text-neu-text-secondary mb-2">
                                        QR Code for: {paymentDescription}
                                    </div>
                                    <div className="w-32 h-32 bg-white mx-auto rounded-lg flex items-center justify-center">
                                        <QrCode className="w-16 h-16 text-black" />
                                    </div>
                                    <div className="text-xs text-neu-text-secondary mt-2">
                                        Amount: KES {paymentLinkAmount.toLocaleString()}
                                    </div>
                                </div>
                            )}
                            
                            <Badge className="bg-blue-100 text-blue-800">
                                Coming Soon - QR Code Generator
                            </Badge>
                        </div>
                    </TabsContent>

                    <TabsContent value="embedded" className="mt-6">
                        <div className="neu-inset p-4 rounded-xl">
                            <h4 className="font-medium text-neu-text-primary mb-3">
                                Embedded Checkout
                            </h4>
                            <p className="text-sm text-neu-text-secondary mb-4">
                                Add payment buttons directly to your website or app
                            </p>
                            
                            <div className="neu-button p-4 rounded-xl mb-4">
                                <h5 className="font-medium text-neu-text-primary mb-2">
                                    Sample Checkout Button
                                </h5>
                                <Button className="neu-button-interactive w-full mb-2">
                                    <CreditCard className="w-4 h-4 mr-2" />
                                    Pay with M-Pesa
                                </Button>
                                <Button variant="outline" className="neu-button w-full">
                                    <CreditCard className="w-4 h-4 mr-2" />
                                    Pay with Card
                                </Button>
                            </div>

                            <div className="text-xs text-neu-text-secondary">
                                <strong>Integration Code:</strong>
                                <div className="neu-inset p-3 rounded-lg mt-2 font-mono">
                                    {`<script src="peakbooks-checkout.js"></script>`}
                                    <br />
                                    {`<div id="peakbooks-checkout" data-amount="5000" data-currency="KES"></div>`}
                                </div>
                            </div>
                        </div>
                    </TabsContent>
                </Tabs>

                {/* Payment Methods Supported */}
                <div className="neu-inset p-4 rounded-xl mt-6">
                    <h4 className="font-medium text-neu-text-primary mb-3">
                        Supported Payment Methods
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="neu-button p-3 rounded-xl text-center">
                            <Smartphone className="w-6 h-6 mx-auto text-green-600 mb-1" />
                            <div className="text-xs font-medium">M-Pesa</div>
                        </div>
                        <div className="neu-button p-3 rounded-xl text-center">
                            <CreditCard className="w-6 h-6 mx-auto text-blue-600 mb-1" />
                            <div className="text-xs font-medium">Cards</div>
                        </div>
                        <div className="neu-button p-3 rounded-xl text-center">
                            <Smartphone className="w-6 h-6 mx-auto text-orange-600 mb-1" />
                            <div className="text-xs font-medium">Airtel Money</div>
                        </div>
                        <div className="neu-button p-3 rounded-xl text-center">
                            <CreditCard className="w-6 h-6 mx-auto text-purple-600 mb-1" />
                            <div className="text-xs font-medium">Bank Transfer</div>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}