import React, { useState, useEffect, useCallback } from 'react';
import { PeakAdvisorLog } from '@/api/entities';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { Search, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import ReactMarkdown from 'react-markdown';

export default function AdminPeakAdvisorLogs() {
    const [logs, setLogs] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const { toast } = useToast();

    const loadLogs = useCallback(async () => {
        setIsLoading(true);
        try {
            const allLogs = await PeakAdvisorLog.list('-created_date', 100); // Get latest 100 logs
            setLogs(allLogs || []);
        } catch (error) {
            console.error('Error loading PeakAdvisor logs:', error);
            toast({
                title: 'Error',
                description: 'Failed to load Advisor logs.',
                variant: 'destructive'
            });
        }
        setIsLoading(false);
    }, [toast]);

    useEffect(() => {
        loadLogs();
    }, [loadLogs]);

    const filteredLogs = logs.filter(log =>
        log.user_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.user_message?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.ai_response?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (isLoading) {
        return (
            <Card className="neu-card">
                <CardContent className="flex items-center justify-center p-8">
                    <Loader2 className="w-8 h-8 animate-spin text-neu-accent" />
                    <span className="ml-2 text-neu-text-primary">Loading Advisor Logs...</span>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="neu-card">
            <CardHeader>
                <CardTitle className="text-neu-text-primary">PeakAdvisor Conversation Logs ({filteredLogs.length})</CardTitle>
                <div className="relative mt-4">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neu-text-secondary w-4 h-4" />
                    <Input
                        placeholder="Search by email or message content..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 neu-inset border-0"
                    />
                </div>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>User</TableHead>
                            <TableHead>Interaction</TableHead>
                            <TableHead>Advisor</TableHead>
                            <TableHead>Timestamp</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredLogs.map(log => (
                            <TableRow key={log.id}>
                                <TableCell>
                                    <p className="font-medium">{log.user_email}</p>
                                    <p className="text-xs text-neu-text-secondary">{log.company_id}</p>
                                </TableCell>
                                <TableCell>
                                    <div className="prose prose-sm max-w-xl">
                                        <p className="font-semibold">User:</p>
                                        <ReactMarkdown>{log.user_message}</ReactMarkdown>
                                        <p className="font-semibold mt-2">AI:</p>
                                        <ReactMarkdown>{log.ai_response}</ReactMarkdown>
                                    </div>
                                </TableCell>
                                <TableCell>{log.advisor_name}</TableCell>
                                <TableCell>
                                    {format(new Date(log.created_date), 'MMM dd, yyyy HH:mm')}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}