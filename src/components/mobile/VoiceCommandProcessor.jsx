import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Mic, MicOff, Volume2, Loader2, MessageSquare } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { InvokeLLM } from '@/api/integrations';
import { Invoice } from '@/api/entities';
import { Expense } from '@/api/entities';
import { Customer } from '@/api/entities';

export default function VoiceCommandProcessor({ onActionCompleted }) {
    const [isListening, setIsListening] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [parsedCommand, setParsedCommand] = useState(null);
    const [recognition, setRecognition] = useState(null);
    const { toast } = useToast();

    useEffect(() => {
        // Initialize speech recognition
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            const recognition = new SpeechRecognition();
            
            recognition.continuous = false;
            recognition.interimResults = false;
            recognition.lang = 'en-US';
            
            recognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                setTranscript(transcript);
                processVoiceCommand(transcript);
            };
            
            recognition.onerror = (event) => {
                console.error('Speech recognition error:', event.error);
                toast({
                    title: "Speech Recognition Error",
                    description: "Please try again or check your microphone permissions",
                    variant: "destructive"
                });
                setIsListening(false);
            };
            
            recognition.onend = () => {
                setIsListening(false);
            };
            
            setRecognition(recognition);
        }
    }, []);

    const startListening = () => {
        if (!recognition) {
            toast({
                title: "Speech Recognition Not Supported",
                description: "Your browser doesn't support speech recognition",
                variant: "destructive"
            });
            return;
        }

        setIsListening(true);
        setTranscript('');
        setParsedCommand(null);
        recognition.start();
    };

    const stopListening = () => {
        if (recognition) {
            recognition.stop();
        }
        setIsListening(false);
    };

    const processVoiceCommand = async (transcript) => {
        setIsProcessing(true);
        try {
            // Use AI to parse the voice command
            const prompt = `
            Parse this voice command for a business accounting system:
            "${transcript}"

            Extract the intent and parameters. Possible intents:
            - create_invoice: Create an invoice for a customer
            - record_expense: Record a business expense
            - add_customer: Add a new customer
            - check_balance: Check account balance or cash flow
            - generate_report: Generate a financial report

            Return structured data with intent, confidence, and extracted parameters.
            `;

            const aiResponse = await InvokeLLM({
                prompt,
                response_json_schema: {
                    type: "object",
                    properties: {
                        intent: { 
                            type: "string",
                            enum: ["create_invoice", "record_expense", "add_customer", "check_balance", "generate_report", "unknown"]
                        },
                        confidence: { type: "number" },
                        parameters: {
                            type: "object",
                            properties: {
                                customer_name: { type: "string" },
                                amount: { type: "number" },
                                description: { type: "string" },
                                category: { type: "string" },
                                vendor_name: { type: "string" },
                                email: { type: "string" },
                                phone: { type: "string" }
                            }
                        },
                        suggested_action: { type: "string" }
                    }
                }
            });

            setParsedCommand(aiResponse);

            if (aiResponse.confidence > 0.7) {
                await executeCommand(aiResponse);
            }

        } catch (error) {
            console.error('Error processing voice command:', error);
            toast({
                title: "Processing Failed",
                description: "Failed to understand the command. Please try again.",
                variant: "destructive"
            });
        } finally {
            setIsProcessing(false);
        }
    };

    const executeCommand = async (command) => {
        try {
            switch (command.intent) {
                case 'create_invoice':
                    await createInvoiceFromVoice(command.parameters);
                    break;
                case 'record_expense':
                    await recordExpenseFromVoice(command.parameters);
                    break;
                case 'add_customer':
                    await addCustomerFromVoice(command.parameters);
                    break;
                default:
                    toast({
                        title: "Command Recognized",
                        description: command.suggested_action || "Command understood but not yet implemented",
                        variant: "default"
                    });
            }
        } catch (error) {
            console.error('Error executing command:', error);
            toast({
                title: "Execution Failed",
                description: "Failed to execute the command. Please try manually.",
                variant: "destructive"
            });
        }
    };

    const createInvoiceFromVoice = async (params) => {
        if (!params.customer_name || !params.amount) {
            toast({
                title: "Incomplete Information",
                description: "Need customer name and amount to create invoice",
                variant: "destructive"
            });
            return;
        }

        // Check if customer exists
        let customer = await Customer.filter({ customer_name: params.customer_name });
        if (customer.length === 0) {
            toast({
                title: "Customer Not Found",
                description: `Customer "${params.customer_name}" not found. Please add them first.`,
                variant: "destructive"
            });
            return;
        }

        const invoiceData = {
            customer_id: customer[0].id,
            client_name: params.customer_name,
            client_email: customer[0].contact_email,
            invoice_date: new Date().toISOString().split('T')[0],
            due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            line_items: [{
                description: params.description || 'Voice-created item',
                quantity: 1,
                unit_price: params.amount,
                total: params.amount
            }],
            subtotal: params.amount,
            tax_amount: params.amount * 0.16,
            total_amount: params.amount * 1.16,
            status: 'draft'
        };

        const newInvoice = await Invoice.create(invoiceData);
        
        toast({
            title: "Invoice Created!",
            description: `Created invoice for ${params.customer_name} - KES ${params.amount.toLocaleString()}`,
            variant: "default"
        });

        if (onActionCompleted) {
            onActionCompleted('invoice', newInvoice);
        }
    };

    const recordExpenseFromVoice = async (params) => {
        if (!params.amount) {
            toast({
                title: "Incomplete Information",
                description: "Need expense amount to record expense",
                variant: "destructive"
            });
            return;
        }

        const expenseData = {
            expense_date: new Date().toISOString().split('T')[0],
            vendor_name: params.vendor_name || 'Voice-recorded vendor',
            description: params.description || 'Voice-recorded expense',
            amount: params.amount,
            category: params.category || 'other',
            status: 'paid',
            payment_method: 'cash'
        };

        const newExpense = await Expense.create(expenseData);
        
        toast({
            title: "Expense Recorded!",
            description: `Recorded ${params.category || 'expense'} - KES ${params.amount.toLocaleString()}`,
            variant: "default"
        });

        if (onActionCompleted) {
            onActionCompleted('expense', newExpense);
        }
    };

    const addCustomerFromVoice = async (params) => {
        if (!params.customer_name) {
            toast({
                title: "Incomplete Information",
                description: "Need customer name to add customer",
                variant: "destructive"
            });
            return;
        }

        const customerData = {
            customer_name: params.customer_name,
            contact_email: params.email || '',
            phone_number: params.phone || '',
            address: ''
        };

        const newCustomer = await Customer.create(customerData);
        
        toast({
            title: "Customer Added!",
            description: `Added customer: ${params.customer_name}`,
            variant: "default"
        });

        if (onActionCompleted) {
            onActionCompleted('customer', newCustomer);
        }
    };

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-neu-accent" />
                    Voice Commands
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="text-center">
                    <Button
                        onClick={isListening ? stopListening : startListening}
                        disabled={isProcessing}
                        className={`w-32 h-32 rounded-full transition-all duration-300 ${
                            isListening 
                                ? 'bg-red-500 hover:bg-red-600 animate-pulse' 
                                : 'neu-button-interactive'
                        }`}
                    >
                        {isProcessing ? (
                            <Loader2 className="w-8 h-8 animate-spin" />
                        ) : isListening ? (
                            <Mic className="w-8 h-8 text-white" />
                        ) : (
                            <MicOff className="w-8 h-8" />
                        )}
                    </Button>
                    
                    <p className="mt-4 text-neu-text-secondary">
                        {isListening ? 'Listening...' : 
                         isProcessing ? 'Processing...' : 
                         'Tap to speak'}
                    </p>
                </div>

                {transcript && (
                    <Alert className="neu-inset">
                        <Volume2 className="h-4 w-4" />
                        <AlertDescription>
                            <strong>You said:</strong> "{transcript}"
                        </AlertDescription>
                    </Alert>
                )}

                {parsedCommand && (
                    <div className="neu-inset p-4 rounded-xl">
                        <div className="flex justify-between items-center mb-2">
                            <h4 className="font-medium text-neu-text-primary">Command Understood</h4>
                            <Badge className={parsedCommand.confidence > 0.8 ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>
                                {Math.round(parsedCommand.confidence * 100)}% confidence
                            </Badge>
                        </div>
                        <p className="text-sm text-neu-text-secondary mb-3">
                            Intent: <span className="font-medium">{parsedCommand.intent.replace('_', ' ')}</span>
                        </p>
                        <p className="text-sm text-neu-text-secondary">
                            Action: {parsedCommand.suggested_action}
                        </p>
                        
                        {parsedCommand.parameters && Object.keys(parsedCommand.parameters).length > 0 && (
                            <div className="mt-3">
                                <p className="text-xs text-neu-text-secondary mb-2">Extracted Parameters:</p>
                                <div className="flex flex-wrap gap-2">
                                    {Object.entries(parsedCommand.parameters).map(([key, value]) => (
                                        value && (
                                            <Badge key={key} className="bg-blue-100 text-blue-800 text-xs">
                                                {key}: {value}
                                            </Badge>
                                        )
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                <div className="neu-inset p-4 rounded-xl">
                    <h4 className="font-medium text-neu-text-primary mb-3">Example Commands:</h4>
                    <ul className="text-sm text-neu-text-secondary space-y-1">
                        <li>• "Create invoice for John Smith for 5000 shillings"</li>
                        <li>• "Record fuel expense of 3000"</li>
                        <li>• "Add customer Mary Johnson email mary@company.com"</li>
                        <li>• "Record office supplies expense 1500 shillings"</li>
                        <li>• "Generate sales report for this month"</li>
                    </ul>
                </div>
            </CardContent>
        </Card>
    );
}