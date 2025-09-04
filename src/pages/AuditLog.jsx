import React, { useState, useEffect } from 'react';
import { AuditLog } from '@/api/entities';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Loader2, ShieldCheck } from 'lucide-react';
import { format } from 'date-fns';

export default function AuditLogPage() {
    const [logs, setLogs] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchLogs = async () => {
            setIsLoading(true);
            try {
                const auditLogs = await AuditLog.list('-created_date');
                setLogs(auditLogs);
            } catch (error) {
                console.error("Failed to fetch audit logs:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchLogs();
    }, []);
    
    const getSeverityBadge = (severity) => {
        switch (severity) {
            case 'low': return <Badge variant="secondary">Low</Badge>;
            case 'medium': return <Badge className="bg-yellow-100 text-yellow-800">Medium</Badge>;
            case 'high': return <Badge className="bg-orange-100 text-orange-800">High</Badge>;
            case 'critical': return <Badge variant="destructive">Critical</Badge>;
            default: return <Badge>{severity}</Badge>;
        }
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <Loader2 className="w-8 h-8 animate-spin text-neu-accent" />
            </div>
        );
    }

    return (
        <div className="p-6 bg-neu-base min-h-screen">
            <div className="max-w-7xl mx-auto">
                <div className="flex items-center gap-4 mb-8">
                    <div className="w-16 h-16 neu-button rounded-3xl flex items-center justify-center">
                        <ShieldCheck className="w-8 h-8 text-neu-accent" />
                    </div>
                    <div>
                        <h1 className="text-4xl font-bold text-neu-text-primary">Audit Log</h1>
                        <p className="text-neu-text-secondary text-lg mt-2">
                            Track all significant activities and changes within your account.
                        </p>
                    </div>
                </div>

                <Card className="neu-card">
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>User</TableHead>
                                    <TableHead>Action</TableHead>
                                    <TableHead>Entity</TableHead>
                                    <TableHead>Description</TableHead>
                                    <TableHead>Severity</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {logs.map(log => (
                                    <TableRow key={log.id}>
                                        <TableCell>{format(new Date(log.created_date), 'dd MMM yyyy, HH:mm')}</TableCell>
                                        <TableCell>{log.user_email}</TableCell>
                                        <TableCell>
                                            <Badge variant="outline">{log.action}</Badge>
                                        </TableCell>
                                        <TableCell>{log.entity_type} ({log.entity_name})</TableCell>
                                        <TableCell>{log.description}</TableCell>
                                        <TableCell>{getSeverityBadge(log.severity)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                         {logs.length === 0 && (
                            <div className="text-center py-12 text-neu-text-secondary">
                                No audit logs found.
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}