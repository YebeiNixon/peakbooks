
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { TrendingUp, Loader2, Download, FileText, FileSpreadsheet } from 'lucide-react';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { generateReport } from '@/api/functions';

export default function CashFlowRunway({ invoices = [], expenses = [], transactions = [] }) {
    const [timeHorizon, setTimeHorizon] = useState(6); // months
    const [forecastData, setForecastData] = useState([]);
    const [insights, setInsights] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        generateForecast();
    }, [invoices, expenses, transactions, timeHorizon]);

    const generateForecast = async () => {
        setIsLoading(true);
        try {
            // Calculate historical averages
            const now = new Date();
            const historicalMonths = 6;
            const historicalStart = new Date(now.getFullYear(), now.getMonth() - historicalMonths, 1);

            // Calculate monthly averages from historical data
            const monthlyRevenue = invoices
                .filter(inv => new Date(inv.invoice_date) >= historicalStart && inv.status === 'paid')
                .reduce((sum, inv) => sum + (inv.total_amount || 0), 0) / historicalMonths;

            const monthlyExpenses = expenses
                .filter(exp => new Date(exp.expense_date) >= historicalStart)
                .reduce((sum, exp) => sum + (exp.amount || 0), 0) / historicalMonths;

            // Get current cash position from latest transactions
            // This logic assumes transactions are aggregated and represent a current balance.
            // A more robust solution would involve getting a bank account's current balance directly.
            // For this forecast context, we'll use a simplified approach based on net transactions.
            const currentCash = transactions.reduce((sum, t) => {
                if (t.transaction_type === 'receipt') {
                    return sum + t.total_amount;
                } else if (t.transaction_type === 'payment') {
                    return sum - t.total_amount;
                }
                return sum;
            }, 0);

            // Generate forecast for selected time horizon
            const forecast = [];
            let runningCash = currentCash;

            for (let month = 0; month < timeHorizon; month++) {
                const forecastDate = new Date(now.getFullYear(), now.getMonth() + month, 1);
                
                // Add some seasonality and growth assumptions
                const seasonalityFactor = 1 + (Math.sin(month * Math.PI / 6) * 0.1); // 10% seasonal variation
                const growthFactor = 1 + (0.02 * month); // 2% monthly growth
                
                const projectedRevenue = monthlyRevenue * seasonalityFactor * growthFactor;
                const projectedExpenses = monthlyExpenses * (1 + (0.01 * month)); // 1% expense inflation
                const netCashFlow = projectedRevenue - projectedExpenses;
                
                runningCash += netCashFlow;

                forecast.push({
                    month: format(forecastDate, 'MMM yyyy'),
                    date: forecastDate,
                    projectedRevenue: Math.round(projectedRevenue),
                    projectedExpenses: Math.round(projectedExpenses),
                    netCashFlow: Math.round(netCashFlow),
                    cumulativeCash: Math.round(runningCash),
                    // breakEvenDays: netCashFlow > 0 ? 0 : Math.abs(runningCash / (netCashFlow / 30)) // This calculation is potentially misleading for forecasting
                });
            }

            setForecastData(forecast);

            // Generate insights
            const newInsights = [];
            
            // Cash runway
            const negativeCashMonth = forecast.find(f => f.cumulativeCash < 0);
            if (negativeCashMonth) {
                newInsights.push({
                    type: 'warning',
                    title: 'Cash Flow Warning',
                    message: `Based on current trends, you may face cash flow challenges by ${negativeCashMonth.month}. Consider increasing revenue or reducing expenses.`
                });
            } else {
                newInsights.push({
                    type: 'positive',
                    title: 'Healthy Cash Flow',
                    message: `Your cash position remains positive throughout the ${timeHorizon}-month forecast period.`
                });
            }

            // Growth trend
            const finalCash = forecast[forecast.length - 1]?.cumulativeCash || 0;
            if (finalCash > currentCash * 1.5) {
                newInsights.push({
                    type: 'positive',
                    title: 'Strong Growth Trajectory',
                    message: 'Your business is projected to grow significantly over the forecast period.'
                });
            } else if (finalCash < currentCash * 0.8) { // If projected cash significantly declines
                newInsights.push({
                    type: 'warning',
                    title: 'Declining Cash Position',
                    message: 'Your cash balance is projected to decline significantly over the forecast period. Review your financial strategy.'
                });
            }

            setInsights(newInsights);
        } catch (error) {
            console.error('Error generating forecast:', error);
            toast({
                title: "Forecast Error",
                description: "Could not generate cash flow forecast. Please try again.",
                variant: "destructive"
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleExport = async (formatType) => {
        setIsExporting(true);
        try {
            const exportData = {
                reportType: 'cashflow_forecast',
                data: {
                    forecast: forecastData,
                    insights: insights,
                    timeHorizon: timeHorizon,
                    generatedDate: new Date().toISOString(),
                    title: `Cash Flow Forecast - ${timeHorizon} Months`,
                    company_name: 'Your Company' // This would typically come from companyProfile or a config
                },
                branding: {
                    company_name: 'Your Company', // Example
                    logo_url: '', // Example
                    pdf_template: 'modern' // Example
                }
            };

            const response = await generateReport({ reportData: exportData, format: formatType });
            
            // Create download link
            const blob = new Blob([response.data], { 
                type: formatType === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
            });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `cashflow-forecast-${timeHorizon}months.${formatType}`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);

            toast({
                title: "Export Successful",
                description: `Cash flow forecast exported as ${formatType.toUpperCase()}.`
            });
        } catch (error) {
            console.error('Error exporting forecast:', error);
            toast({
                title: "Export Failed",
                description: "Could not export forecast. Please try again.",
                variant: "destructive"
            });
        } finally {
            setIsExporting(false);
        }
    };

    const timeHorizonOptions = [
        { value: 3, label: '3 Months' },
        { value: 6, label: '6 Months' },
        { value: 12, label: '1 Year' },
        { value: 18, label: '18 Months' },
        { value: 24, label: '2 Years' }
    ];

    return (
        <Card className="neu-card">
            <CardHeader>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <CardTitle className="flex items-center gap-2 text-neu-text-primary">
                            <TrendingUp className="w-5 h-5 text-neu-accent" />
                            Cash Flow Forecast
                        </CardTitle>
                        <CardDescription className="text-neu-text-secondary">
                            Predictive analysis of your business cash flow
                        </CardDescription>
                    </div>
                    
                    <div className="flex items-center gap-2">
                        <Select value={timeHorizon.toString()} onValueChange={(value) => setTimeHorizon(parseInt(value))}>
                            <SelectTrigger className="w-40 neu-button border-none">
                                <SelectValue placeholder="Select period" />
                            </SelectTrigger>
                            <SelectContent className="neu-card border-none">
                                {timeHorizonOptions.map(option => (
                                    <SelectItem key={option.value} value={option.value.toString()}>
                                        {option.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" disabled={isExporting} className="neu-button">
                                    {isExporting ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <Download className="w-4 h-4" />
                                    )}
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent className="neu-card border-none">
                                <DropdownMenuItem onClick={() => handleExport('pdf')}>
                                    <FileText className="mr-2 h-4 w-4" />
                                    Export as PDF
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleExport('excel')}>
                                    <FileSpreadsheet className="mr-2 h-4 w-4" />
                                    Export as Excel
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>
            </CardHeader>
            
            <CardContent>
                {isLoading ? (
                    <div className="flex items-center justify-center h-64">
                        <Loader2 className="w-8 h-8 animate-spin text-neu-accent" />
                        <span className="ml-2 text-neu-text-secondary">Generating forecast...</span>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {/* Insights Cards */}
                        {insights.length > 0 && (
                            <div className="grid gap-4 md:grid-cols-2">
                                {insights.map((insight, index) => (
                                    <motion.div
                                        key={index}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: index * 0.1 }}
                                        className={`neu-inset p-4 rounded-lg ${
                                            insight.type === 'positive' ? 'border-l-4 border-green-500' :
                                            insight.type === 'warning' ? 'border-l-4 border-orange-500' :
                                            'border-l-4 border-blue-500' // Default or informational
                                        }`}
                                    >
                                        <h4 className="font-semibold text-neu-text-primary mb-2">{insight.title}</h4>
                                        <p className="text-sm text-neu-text-secondary">{insight.message}</p>
                                    </motion.div>
                                ))}
                            </div>
                        )}

                        {/* Forecast Chart */}
                        {forecastData.length > 0 && (
                            <div className="neu-inset p-4 rounded-lg">
                                <ResponsiveContainer width="100%" height={400}>
                                    <LineChart data={forecastData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#d1d5db" opacity={0.3} />
                                        <XAxis 
                                            dataKey="month" 
                                            stroke="#6b7280"
                                            fontSize={12}
                                            angle={-45}
                                            textAnchor="end"
                                            height={60}
                                        />
                                        <YAxis 
                                            stroke="#6b7280"
                                            fontSize={12}
                                            tickFormatter={(value) => `KES ${Math.abs(value).toLocaleString()}`}
                                        />
                                        <Tooltip 
                                            formatter={(value, name) => [
                                                `KES ${value.toLocaleString()}`, 
                                                name === 'cumulativeCash' ? 'Cash Position' :
                                                name === 'projectedRevenue' ? 'Projected Revenue' :
                                                name === 'projectedExpenses' ? 'Projected Expenses' : name
                                            ]}
                                            labelStyle={{ color: '#2c2c2c' }}
                                            contentStyle={{ 
                                                backgroundColor: '#e0e0e0',
                                                border: 'none',
                                                borderRadius: '16px',
                                                boxShadow: '6px 6px 12px rgba(174, 174, 192, 0.4), -6px -6px 12px rgba(255, 255, 255, 0.8)'
                                            }}
                                        />
                                        <Legend wrapperStyle={{ paddingTop: '20px' }} />
                                        <Line 
                                            type="monotone" 
                                            dataKey="cumulativeCash" 
                                            stroke="#10b981" 
                                            strokeWidth={3}
                                            name="Cash Position"
                                            dot={{ fill: '#10b981', strokeWidth: 2, r: 4 }}
                                        />
                                        <Line 
                                            type="monotone" 
                                            dataKey="projectedRevenue" 
                                            stroke="#3b82f6" 
                                            strokeWidth={2}
                                            strokeDasharray="5 5"
                                            name="Projected Revenue"
                                        />
                                        <Line 
                                            type="monotone" 
                                            dataKey="projectedExpenses" 
                                            stroke="#ef4444" 
                                            strokeWidth={2}
                                            strokeDasharray="5 5"
                                            name="Projected Expenses"
                                        />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        )}

                        {/* Forecast Table */}
                        {forecastData.length > 0 && (
                            <div className="neu-inset rounded-lg p-4">
                                <h4 className="font-semibold text-neu-text-primary mb-4">Detailed Forecast</h4>
                                <div className="overflow-x-auto">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Month</TableHead>
                                                <TableHead className="text-right">Revenue</TableHead>
                                                <TableHead className="text-right">Expenses</TableHead>
                                                <TableHead className="text-right">Net Flow</TableHead>
                                                <TableHead className="text-right">Cash Position</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {forecastData.map((row, index) => (
                                                <TableRow key={index}>
                                                    <TableCell className="font-medium">{row.month}</TableCell>
                                                    <TableCell className="text-right text-green-600 font-mono">
                                                        KES {row.projectedRevenue.toLocaleString()}
                                                    </TableCell>
                                                    <TableCell className="text-right text-red-600 font-mono">
                                                        KES {row.projectedExpenses.toLocaleString()}
                                                    </TableCell>
                                                    <TableCell className={`text-right font-mono ${
                                                        row.netCashFlow >= 0 ? 'text-green-600' : 'text-red-600'
                                                    }`}>
                                                        KES {row.netCashFlow.toLocaleString()}
                                                    </TableCell>
                                                    <TableCell className={`text-right font-mono font-bold ${
                                                        row.cumulativeCash >= 0 ? 'text-green-600' : 'text-red-600'
                                                    }`}>
                                                        KES {row.cumulativeCash.toLocaleString()}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
