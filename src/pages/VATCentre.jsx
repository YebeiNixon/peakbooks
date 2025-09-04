import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Download, Loader2 } from 'lucide-react';
import { generateVATReport } from '@/api/functions';
import { useToast } from '@/components/ui/use-toast';

export default function VATCentre() {
    const [period, setPeriod] = useState('');
    const [year, setYear] = useState(new Date().getFullYear());
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();

    // Generate month and year options
    const months = Array.from({ length: 12 }, (_, i) => ({
        value: i + 1,
        label: new Date(0, i).toLocaleString('default', { month: 'long' })
    }));
    const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

    const handleGenerateReport = async () => {
        if (!period || !year) {
            toast({ title: "Selection Missing", description: "Please select a month and year.", variant: "destructive" });
            return;
        }

        setIsLoading(true);
        try {
            const response = await generateVATReport({ month: period, year });
            
            if (response.data) {
                const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `VAT_Return_${months.find(m => m.value == period).label}_${year}.xlsx`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                window.URL.revokeObjectURL(url);
                toast({ title: "Success", description: "VAT report downloaded successfully." });
            } else {
                throw new Error("No data received from report generation.");
            }

        } catch (error) {
            console.error("VAT report generation failed:", error);
            toast({ title: "Generation Failed", description: error.message, variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="p-8">
            <Card className="max-w-2xl mx-auto">
                <CardHeader>
                    <CardTitle>VAT Return Center</CardTitle>
                    <CardDescription>Generate your monthly VAT return file for iTax submission.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="flex gap-4">
                        <Select onValueChange={setPeriod}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select Month" />
                            </SelectTrigger>
                            <SelectContent>
                                {months.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
                            </SelectContent>
                        </Select>
                        <Select onValueChange={setYear} defaultValue={year}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select Year" />
                            </SelectTrigger>
                            <SelectContent>
                                {years.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                    <Button onClick={handleGenerateReport} disabled={isLoading || !period || !year} className="w-full">
                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                        Generate and Download VAT File
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}