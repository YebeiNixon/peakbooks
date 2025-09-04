import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkles, TrendingUp, Clock, Users, Loader2, Lightbulb } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { InvokeLLM } from '@/api/integrations';
import { Customer } from '@/api/entities';
import { Item } from '@/api/entities';
import { Invoice } from '@/api/entities';

export default function SmartInvoiceGenerator({ onInvoiceGenerated }) {
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [customers, setCustomers] = useState([]);
  const [items, setItems] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [customerData, itemData] = await Promise.all([
        Customer.list(),
        Item.list()
      ]);
      setCustomers(customerData || []);
      setItems(itemData || []);
    } catch (error) {
      console.error('Error loading data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load customer and item data',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const generateSmartSuggestions = async (customerId) => {
    if (!customerId) return;

    setIsGenerating(true);
    try {
      const customer = customers.find(c => c.id === customerId);
      if (!customer) return;

      // Get customer's invoice history
      const customerInvoices = await Invoice.filter({ customer_id: customerId });
      
      // Analyze patterns using AI
      const prompt = `
        Analyze this customer's purchase history and suggest the next invoice:
        
        Customer: ${customer.customer_name}
        Business Sector: ${customer.business_sector || 'General'}
        
        Previous Invoices:
        ${customerInvoices.slice(0, 5).map(inv => `
          - Date: ${inv.invoice_date}
          - Amount: KES ${inv.total_amount}
          - Items: ${inv.line_items?.map(item => `${item.description} (${item.quantity})`).join(', ') || 'N/A'}
        `).join('\n')}
        
        Available Items:
        ${items.slice(0, 10).map(item => `
          - ${item.item_name}: KES ${item.unit_price} (${item.description || 'No description'})
        `).join('\n')}
        
        Based on patterns, seasonality, and customer behavior, suggest:
        1. Most likely items they'll order next
        2. Recommended quantities based on history
        3. Best time to send the invoice
        4. Reason for the suggestion
        
        Consider current month: ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
      `;

      const aiResponse = await InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            suggested_items: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  item_name: { type: "string" },
                  suggested_quantity: { type: "number" },
                  confidence: { type: "number" },
                  reason: { type: "string" }
                }
              }
            },
            best_time_to_send: { type: "string" },
            total_estimated_value: { type: "number" },
            insights: { type: "array", items: { type: "string" } }
          }
        }
      });

      setSuggestions(aiResponse);
      
    } catch (error) {
      console.error('Error generating suggestions:', error);
      toast({
        title: 'AI Suggestion Failed',
        description: 'Could not generate smart suggestions. Try manually selecting items.',
        variant: 'destructive'
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const createInvoiceFromSuggestion = async () => {
    if (!selectedCustomer || !suggestions.suggested_items?.length) return;

    try {
      const customer = customers.find(c => c.id === selectedCustomer);
      
      // Map suggested items to actual items
      const lineItems = suggestions.suggested_items.map(suggestion => {
        const item = items.find(i => 
          i.item_name.toLowerCase().includes(suggestion.item_name.toLowerCase())
        );
        
        if (!item) return null;
        
        const quantity = suggestion.suggested_quantity || 1;
        const unitPrice = item.unit_price || 0;
        const total = quantity * unitPrice;
        
        return {
          item_id: item.id,
          description: item.item_name,
          quantity,
          unit_price: unitPrice,
          total
        };
      }).filter(Boolean);

      if (lineItems.length === 0) {
        toast({
          title: 'No Matching Items',
          description: 'Could not find matching items for suggestions',
          variant: 'destructive'
        });
        return;
      }

      const subtotal = lineItems.reduce((sum, item) => sum + item.total, 0);
      const taxAmount = subtotal * 0.16; // 16% VAT
      const totalAmount = subtotal + taxAmount;

      // Generate invoice number
      const existingInvoices = await Invoice.list();
      const invoiceNumber = `INV-${String(existingInvoices.length + 1).padStart(4, '0')}`;

      const invoiceData = {
        invoice_number: invoiceNumber,
        customer_id: selectedCustomer,
        client_name: customer.customer_name,
        client_email: customer.contact_email,
        client_address: customer.address || '',
        invoice_date: new Date().toISOString().split('T')[0],
        due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        line_items: lineItems,
        subtotal,
        tax_amount: taxAmount,
        total_amount: totalAmount,
        currency: 'KES',
        status: 'draft',
        notes: `Generated by AI based on customer purchase patterns. ${suggestions.insights?.join(' ') || ''}`
      };

      const newInvoice = await Invoice.create(invoiceData);
      
      toast({
        title: 'Smart Invoice Created!',
        description: `Invoice ${invoiceNumber} generated with AI suggestions for ${customer.customer_name}`,
      });

      if (onInvoiceGenerated) {
        onInvoiceGenerated(newInvoice);
      }

      // Reset
      setSelectedCustomer('');
      setSuggestions([]);

    } catch (error) {
      console.error('Error creating invoice:', error);
      toast({
        title: 'Invoice Creation Failed',
        description: 'Could not create the invoice. Please try again.',
        variant: 'destructive'
      });
    }
  };

  if (isLoading) {
    return (
      <Card className="neu-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            Smart Invoice Generator
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            <div className="h-10 bg-gray-200 rounded"></div>
            <div className="h-20 bg-gray-200 rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="neu-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-600" />
          Smart Invoice Generator
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <label className="text-sm font-medium mb-2 block">Select Customer</label>
          <Select 
            value={selectedCustomer} 
            onValueChange={(value) => {
              setSelectedCustomer(value);
              generateSmartSuggestions(value);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Choose a customer for AI analysis..." />
            </SelectTrigger>
            <SelectContent>
              {customers.map(customer => (
                <SelectItem key={customer.id} value={customer.id}>
                  <div className="flex items-center justify-between w-full">
                    <span>{customer.customer_name}</span>
                    <Badge variant="outline" className="ml-2">
                      {customer.contact_email}
                    </Badge>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {isGenerating && (
          <div className="flex items-center justify-center py-8">
            <div className="text-center">
              <Loader2 className="w-8 h-8 animate-spin text-purple-600 mx-auto mb-4" />
              <p className="text-sm text-gray-600">AI is analyzing customer patterns...</p>
            </div>
          </div>
        )}

        {suggestions.suggested_items && suggestions.suggested_items.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <Lightbulb className="w-5 h-5 text-yellow-500" />
              <h3 className="font-semibold">AI Suggestions</h3>
            </div>

            <div className="grid gap-4">
              {suggestions.suggested_items.map((suggestion, index) => (
                <div key={index} className="p-4 border rounded-lg bg-gradient-to-r from-purple-50 to-blue-50">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-medium">{suggestion.item_name}</h4>
                      <p className="text-sm text-gray-600 mt-1">{suggestion.reason}</p>
                      <p className="text-sm font-medium mt-2">
                        Suggested Quantity: {suggestion.suggested_quantity}
                      </p>
                    </div>
                    <Badge 
                      className={
                        suggestion.confidence > 80 ? 'bg-green-100 text-green-800' :
                        suggestion.confidence > 60 ? 'bg-yellow-100 text-yellow-800' :
                        'bg-gray-100 text-gray-800'
                      }
                    >
                      {suggestion.confidence}% confidence
                    </Badge>
                  </div>
                </div>
              ))}
            </div>

            {suggestions.insights && suggestions.insights.length > 0 && (
              <div className="p-4 bg-blue-50 rounded-lg">
                <h4 className="font-medium mb-2 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Business Insights
                </h4>
                <ul className="space-y-1 text-sm text-gray-700">
                  {suggestions.insights.map((insight, index) => (
                    <li key={index}>• {insight}</li>
                  ))}
                </ul>
              </div>
            )}

            {suggestions.best_time_to_send && (
              <div className="p-4 bg-green-50 rounded-lg">
                <h4 className="font-medium mb-2 flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Optimal Timing
                </h4>
                <p className="text-sm text-gray-700">{suggestions.best_time_to_send}</p>
              </div>
            )}

            {suggestions.total_estimated_value && (
              <div className="p-4 bg-indigo-50 rounded-lg">
                <h4 className="font-medium mb-2">Estimated Invoice Value</h4>
                <p className="text-2xl font-bold text-indigo-600">
                  KES {suggestions.total_estimated_value.toLocaleString()}
                </p>
              </div>
            )}

            <Button 
              onClick={createInvoiceFromSuggestion}
              className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
              size="lg"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Create Smart Invoice
            </Button>
          </div>
        )}

        {selectedCustomer && !isGenerating && (!suggestions.suggested_items || suggestions.suggested_items.length === 0) && (
          <div className="text-center py-8">
            <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Purchase History</h3>
            <p className="text-gray-500">This customer doesn't have enough purchase history for AI suggestions.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}