import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { TrendingUp, TrendingDown, AlertTriangle, Calendar, DollarSign, Brain } from 'lucide-react';
import { InvokeLLM } from '@/api/integrations';
import { useToast } from '@/components/ui/use-toast';

export default function CashFlowPredictor({ transactions = [], invoices = [], expenses = [], period = 'this_month' }) {
  const [prediction, setPrediction] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [chartData, setChartData] = useState([]);
  const { toast } = useToast();

  useEffect(() => {
    generatePrediction();
  }, [transactions, invoices, expenses, period]);

  const generatePrediction = async () => {
    setIsLoading(true);
    try {
      // Prepare historical data
      const historicalData = prepareHistoricalData();
      
      if (historicalData.length < 3) {
        setPrediction({
          error: 'Insufficient data for prediction. Need at least 3 months of data.',
          confidence: 0
        });
        setIsLoading(false);
        return;
      }

      // Use AI to generate cash flow prediction
      const prompt = `
        Analyze this business cash flow data and predict the next 3 months:
        
        Historical Monthly Data:
        ${historicalData.map(month => `
          ${month.month}: 
          - Cash In: KES ${month.cashIn}
          - Cash Out: KES ${month.cashOut}
          - Net Flow: KES ${month.netFlow}
          - End Balance: KES ${month.balance}
        `).join('\n')}
        
        Current Outstanding:
        - Unpaid Invoices: KES ${getOutstandingInvoices()}
        - Pending Expenses: KES ${getPendingExpenses()}
        
        Analyze trends and predict:
        1. Next 3 months cash flow
        2. Potential cash shortage dates
        3. Recommended actions
        4. Confidence level (0-100)
        5. Key risk factors
      `;

      const aiResponse = await InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            predictions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  month: { type: "string" },
                  predicted_cash_in: { type: "number" },
                  predicted_cash_out: { type: "number" },
                  predicted_balance: { type: "number" },
                  confidence: { type: "number" }
                }
              }
            },
            cash_shortage_alerts: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  date: { type: "string" },
                  shortage_amount: { type: "number" },
                  severity: { type: "string" }
                }
              }
            },
            recommendations: {
              type: "array",
              items: { type: "string" }
            },
            overall_confidence: { type: "number" },
            risk_factors: {
              type: "array",
              items: { type: "string" }
            }
          }
        }
      });

      setPrediction(aiResponse);
      
      // Combine historical and predicted data for chart
      const combinedData = [
        ...historicalData,
        ...aiResponse.predictions.map(p => ({
          month: p.month,
          cashIn: p.predicted_cash_in,
          cashOut: p.predicted_cash_out,
          netFlow: p.predicted_cash_in - p.predicted_cash_out,
          balance: p.predicted_balance,
          isPredicted: true
        }))
      ];
      
      setChartData(combinedData);

    } catch (error) {
      console.error('Error generating cash flow prediction:', error);
      toast({
        title: 'Prediction Error',
        description: 'Could not generate cash flow prediction',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const prepareHistoricalData = () => {
    const monthlyData = {};
    const currentDate = new Date();
    
    // Get last 6 months of data
    for (let i = 5; i >= 0; i--) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
      const monthKey = date.toISOString().slice(0, 7); // YYYY-MM
      const monthName = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      
      monthlyData[monthKey] = {
        month: monthName,
        cashIn: 0,
        cashOut: 0,
        netFlow: 0,
        balance: 0
      };
    }

    // Process transactions
    transactions.forEach(txn => {
      const monthKey = txn.transaction_date.slice(0, 7);
      if (monthlyData[monthKey]) {
        if (txn.transaction_type === 'receipt' || txn.transaction_type === 'sale') {
          monthlyData[monthKey].cashIn += txn.total_amount || 0;
        } else if (txn.transaction_type === 'payment' || txn.transaction_type === 'expense') {
          monthlyData[monthKey].cashOut += txn.total_amount || 0;
        }
      }
    });

    // Process invoices (cash in)
    invoices.forEach(inv => {
      if (inv.status === 'paid') {
        const monthKey = inv.invoice_date.slice(0, 7);
        if (monthlyData[monthKey]) {
          monthlyData[monthKey].cashIn += inv.total_amount || 0;
        }
      }
    });

    // Process expenses (cash out)
    expenses.forEach(exp => {
      if (exp.status === 'paid') {
        const monthKey = exp.expense_date.slice(0, 7);
        if (monthlyData[monthKey]) {
          monthlyData[monthKey].cashOut += exp.amount || 0;
        }
      }
    });

    // Calculate net flow and running balance
    let runningBalance = 0;
    return Object.values(monthlyData).map(month => {
      month.netFlow = month.cashIn - month.cashOut;
      runningBalance += month.netFlow;
      month.balance = runningBalance;
      return month;
    });
  };

  const getOutstandingInvoices = () => {
    return invoices
      .filter(inv => inv.status !== 'paid' && inv.status !== 'cancelled')
      .reduce((sum, inv) => sum + (inv.balance_due || inv.total_amount || 0), 0);
  };

  const getPendingExpenses = () => {
    return expenses
      .filter(exp => exp.status === 'unpaid')
      .reduce((sum, exp) => sum + (exp.amount || 0), 0);
  };

  const getSeverityColor = (severity) => {
    switch (severity?.toLowerCase()) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <Card className="neu-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5" />
            AI Cash Flow Predictor
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            <div className="h-64 bg-gray-200 rounded"></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="h-20 bg-gray-200 rounded"></div>
              <div className="h-20 bg-gray-200 rounded"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (prediction?.error) {
    return (
      <Card className="neu-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5" />
            AI Cash Flow Predictor
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{prediction.error}</AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="neu-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="w-5 h-5 text-purple-600" />
          AI Cash Flow Predictor
          {prediction?.overall_confidence && (
            <Badge className="ml-2">
              {prediction.overall_confidence}% confident
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Cash Flow Chart */}
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip 
                formatter={(value, name) => [
                  `KES ${value?.toLocaleString() || 0}`, 
                  name === 'balance' ? 'Balance' : name === 'cashIn' ? 'Cash In' : 'Cash Out'
                ]}
              />
              <ReferenceLine y={0} stroke="#ef4444" strokeDasharray="2 2" />
              <Line 
                type="monotone" 
                dataKey="balance" 
                stroke="#6366f1" 
                strokeWidth={3}
                dot={(props) => {
                  if (props.payload?.isPredicted) {
                    return <circle {...props} fill="#a855f7" stroke="#a855f7" strokeWidth={2} r={4} />;
                  }
                  return <circle {...props} fill="#6366f1" stroke="#6366f1" strokeWidth={2} r={3} />;
                }}
              />
              <Line 
                type="monotone" 
                dataKey="cashIn" 
                stroke="#10b981" 
                strokeWidth={2}
                strokeDasharray={(entry) => entry?.isPredicted ? "5 5" : "0"}
              />
              <Line 
                type="monotone" 
                dataKey="cashOut" 
                stroke="#ef4444" 
                strokeWidth={2}
                strokeDasharray={(entry) => entry?.isPredicted ? "5 5" : "0"}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Cash Shortage Alerts */}
        {prediction?.cash_shortage_alerts && prediction.cash_shortage_alerts.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500" />
              Cash Flow Alerts
            </h3>
            {prediction.cash_shortage_alerts.map((alert, index) => (
              <Alert key={index} className="border-red-200">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  <div className="flex justify-between items-center">
                    <span>
                      Potential shortage of <strong>KES {alert.shortage_amount?.toLocaleString()}</strong> around {alert.date}
                    </span>
                    <Badge className={getSeverityColor(alert.severity)}>
                      {alert.severity}
                    </Badge>
                  </div>
                </AlertDescription>
              </Alert>
            ))}
          </div>
        )}

        {/* Recommendations */}
        {prediction?.recommendations && prediction.recommendations.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-semibold flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-green-600" />
              AI Recommendations
            </h3>
            <ul className="space-y-2">
              {prediction.recommendations.map((rec, index) => (
                <li key={index} className="flex items-start gap-2 p-3 bg-green-50 rounded-lg">
                  <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
                  <span className="text-sm">{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Risk Factors */}
        {prediction?.risk_factors && prediction.risk_factors.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-yellow-600" />
              Risk Factors
            </h3>
            <ul className="space-y-2">
              {prediction.risk_factors.map((risk, index) => (
                <li key={index} className="flex items-start gap-2 p-3 bg-yellow-50 rounded-lg">
                  <div className="w-2 h-2 bg-yellow-500 rounded-full mt-2 flex-shrink-0"></div>
                  <span className="text-sm">{risk}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <Button onClick={generatePrediction} className="w-full neu-button-interactive">
          <Brain className="w-4 h-4 mr-2" />
          Refresh Prediction
        </Button>
      </CardContent>
    </Card>
  );
}