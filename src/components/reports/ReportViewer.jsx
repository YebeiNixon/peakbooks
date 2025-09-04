import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Download, FileText, X, Maximize2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/components/ui/use-toast';

// Define which report types are supported for PDF export
const SUPPORTED_EXPORT_TYPES = [
    'profit_loss',
    'balance_sheet', 
    'cash_flow',
    'trial_balance',
    'general_ledger',
    'aged_receivables',
    'sales_by_customer',
    'expense_analysis',
    'vat_report'
];

export default function ReportViewer({ reportComponent, reportTitle, reportType, isOpen, onClose, data = {} }) {
    const [isExporting, setIsExporting] = useState(false);
    const { toast } = useToast();

    const handleExport = async (format) => {
        // Check if report type is supported
        if (!SUPPORTED_EXPORT_TYPES.includes(reportType)) {
            toast({
                title: 'Export Not Available',
                description: `PDF export is not yet available for ${reportTitle}. You can use your browser's print function instead.`,
                variant: 'destructive'
            });
            return;
        }

        setIsExporting(true);
        try {
            const { generateReport } = await import('@/api/functions');
            const response = await generateReport({ 
                reportData: { reportType, data, format }
            });
            
            if (response.data) {
                const mimeType = format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
                const blob = new Blob([response.data], { type: mimeType });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${reportTitle.toLowerCase().replace(/\s+/g, '-')}.${format}`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                window.URL.revokeObjectURL(url);
                
                toast({
                    title: 'Export Successful',
                    description: `${reportTitle} exported as ${format.toUpperCase()}`
                });
            }
        } catch (error) {
            console.error('Export error:', error);
            toast({
                title: 'Export Failed',
                description: error.message || 'Failed to export report. Please try again.',
                variant: 'destructive'
            });
        } finally {
            setIsExporting(false);
        }
    };

    const handlePrint = () => {
        window.print();
        toast({
            title: 'Print Dialog Opened',
            description: 'Use your browser\'s print function to save as PDF or print the report.'
        });
    };

    const isExportSupported = SUPPORTED_EXPORT_TYPES.includes(reportType);

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 bg-neu-base"
                >
                    {/* Header */}
                    <div className="sticky top-0 z-10 bg-neu-base/95 backdrop-blur-sm border-b border-neu-text-secondary/10 p-4">
                        <div className="flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <Button
                                    onClick={onClose}
                                    variant="ghost"
                                    size="icon"
                                    className="neu-button"
                                >
                                    <X className="w-5 h-5" />
                                </Button>
                                <h1 className="text-2xl font-bold text-neu-text-primary">{reportTitle}</h1>
                            </div>
                            
                            <div className="flex items-center gap-2">
                                {isExportSupported ? (
                                    <>
                                        <Button
                                            onClick={() => handleExport('pdf')}
                                            disabled={isExporting}
                                            className="neu-button-interactive gap-2"
                                        >
                                            <FileText className="w-4 h-4" />
                                            {isExporting ? 'Exporting...' : 'Export PDF'}
                                        </Button>
                                        <Button
                                            onClick={() => handleExport('excel')}
                                            disabled={isExporting}
                                            className="neu-button-interactive gap-2"
                                        >
                                            <Download className="w-4 h-4" />
                                            Export Excel
                                        </Button>
                                    </>
                                ) : (
                                    <Button
                                        onClick={handlePrint}
                                        className="neu-button-interactive gap-2"
                                    >
                                        <FileText className="w-4 h-4" />
                                        Print/Save PDF
                                    </Button>
                                )}
                            </div>
                        </div>
                        {!isExportSupported && (
                            <div className="mt-2 text-sm text-neu-text-secondary">
                                💡 Use your browser's print function (Ctrl+P) to save this report as PDF
                            </div>
                        )}
                    </div>

                    {/* Content */}
                    <div className="h-[calc(100vh-80px)] overflow-auto p-6">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 }}
                            className="max-w-7xl mx-auto"
                        >
                            {reportComponent}
                        </motion.div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}