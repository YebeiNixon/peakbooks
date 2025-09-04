import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar, Download, Filter, Search, User, Clock, FileText } from "lucide-react";
import { AuditLog } from "@/api/entities";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";

export default function AuditTrail() {
    const [auditLogs, setAuditLogs] = useState([]);
    const [filteredLogs, setFilteredLogs] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [filters, setFilters] = useState({
        searchTerm: '',
        entityType: 'all',
        action: 'all',
        severity: 'all',
        dateFrom: '',
        dateTo: '',
        userEmail: ''
    });
    const { toast } = useToast();

    useEffect(() => {
        loadAuditLogs();
    }, []);

    useEffect(() => {
        applyFilters();
    }, [auditLogs, filters]);

    const loadAuditLogs = async () => {
        setIsLoading(true);
        try {
            const logs = await AuditLog.list('-created_date', 500); // Get latest 500 logs
            setAuditLogs(logs || []);
        } catch (error) {
            console.error('Failed to load audit logs:', error);
            toast({
                title: "Error",
                description: "Failed to load audit trail",
                variant: "destructive"
            });
        } finally {
            setIsLoading(false);
        }
    };

    const applyFilters = () => {
        let filtered = [...auditLogs];

        // Search filter
        if (filters.searchTerm) {
            const searchLower = filters.searchTerm.toLowerCase();
            filtered = filtered.filter(log => 
                log.description?.toLowerCase().includes(searchLower) ||
                log.entity_name?.toLowerCase().includes(searchLower) ||
                log.user_name?.toLowerCase().includes(searchLower) ||
                log.user_email?.toLowerCase().includes(searchLower)
            );
        }

        // Entity type filter
        if (filters.entityType !== 'all') {
            filtered = filtered.filter(log => log.entity_type === filters.entityType);
        }

        // Action filter
        if (filters.action !== 'all') {
            filtered = filtered.filter(log => log.action === filters.action);
        }

        // Severity filter
        if (filters.severity !== 'all') {
            filtered = filtered.filter(log => log.severity === filters.severity);
        }

        // User email filter
        if (filters.userEmail) {
            filtered = filtered.filter(log => 
                log.user_email?.toLowerCase().includes(filters.userEmail.toLowerCase())
            );
        }

        // Date range filter
        if (filters.dateFrom) {
            filtered = filtered.filter(log => 
                new Date(log.created_date) >= new Date(filters.dateFrom)
            );
        }
        if (filters.dateTo) {
            filtered = filtered.filter(log => 
                new Date(log.created_date) <= new Date(filters.dateTo + 'T23:59:59')
            );
        }

        setFilteredLogs(filtered);
    };

    const handleFilterChange = (key, value) => {
        setFilters(prev => ({ ...prev, [key]: value }));
    };

    const clearFilters = () => {
        setFilters({
            searchTerm: '',
            entityType: 'all',
            action: 'all',
            severity: 'all',
            dateFrom: '',
            dateTo: '',
            userEmail: ''
        });
    };

    const exportAuditLog = () => {
        // Create CSV content
        const headers = ['Date', 'User', 'Action', 'Entity', 'Description', 'Severity', 'IP Address'];
        const csvContent = [
            headers.join(','),
            ...filteredLogs.map(log => [
                format(new Date(log.created_date), 'yyyy-MM-dd HH:mm:ss'),
                `"${log.user_name || log.user_email}"`,
                log.action,
                log.entity_type || '',
                `"${log.description?.replace(/"/g, '""') || ''}"`,
                log.severity,
                log.ip_address || ''
            ].join(','))
        ].join('\n');

        // Download file
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `audit_log_${format(new Date(), 'yyyy-MM-dd')}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();

        toast({
            title: "Export Complete",
            description: "Audit log has been exported to CSV"
        });
    };

    const getSeverityColor = (severity) => {
        const colors = {
            low: 'bg-blue-100 text-blue-800',
            medium: 'bg-yellow-100 text-yellow-800',
            high: 'bg-orange-100 text-orange-800',
            critical: 'bg-red-100 text-red-800'
        };
        return colors[severity] || 'bg-gray-100 text-gray-800';
    };

    const getActionIcon = (action) => {
        const icons = {
            login: User,
            logout: User,
            create: FileText,
            update: FileText,
            delete: FileText,
            view: FileText
        };
        const Icon = icons[action] || FileText;
        return <Icon className="w-4 h-4" />;
    };

    return (
        <div className="space-y-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="neu-card">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total Actions</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{filteredLogs.length}</div>
                    </CardContent>
                </Card>
                <Card className="neu-card">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Critical Events</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-red-600">
                            {filteredLogs.filter(log => log.severity === 'critical').length}
                        </div>
                    </CardContent>
                </Card>
                <Card className="neu-card">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Unique Users</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {new Set(filteredLogs.map(log => log.user_email)).size}
                        </div>
                    </CardContent>
                </Card>
                <Card className="neu-card">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Today's Actions</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {filteredLogs.filter(log => 
                                format(new Date(log.created_date), 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd')
                            ).length}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Filters */}
            <Card className="neu-card">
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle className="flex items-center gap-2">
                            <Filter className="w-5 h-5" />
                            Audit Trail Filters
                        </CardTitle>
                        <div className="flex gap-2">
                            <Button variant="outline" size="sm" onClick={clearFilters}>
                                Clear Filters
                            </Button>
                            <Button variant="outline" size="sm" onClick={exportAuditLog}>
                                <Download className="w-4 h-4 mr-2" />
                                Export CSV
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                            <Input
                                placeholder="Search..."
                                value={filters.searchTerm}
                                onChange={(e) => handleFilterChange('searchTerm', e.target.value)}
                                className="pl-10"
                            />
                        </div>

                        <Select value={filters.entityType} onValueChange={(value) => handleFilterChange('entityType', value)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Entity Type" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Entities</SelectItem>
                                <SelectItem value="Invoice">Invoices</SelectItem>
                                <SelectItem value="Expense">Expenses</SelectItem>
                                <SelectItem value="Transaction">Transactions</SelectItem>
                                <SelectItem value="Customer">Customers</SelectItem>
                                <SelectItem value="User">Users</SelectItem>
                            </SelectContent>
                        </Select>

                        <Select value={filters.action} onValueChange={(value) => handleFilterChange('action', value)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Action" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Actions</SelectItem>
                                <SelectItem value="create">Create</SelectItem>
                                <SelectItem value="update">Update</SelectItem>
                                <SelectItem value="delete">Delete</SelectItem>
                                <SelectItem value="login">Login</SelectItem>
                                <SelectItem value="logout">Logout</SelectItem>
                            </SelectContent>
                        </Select>

                        <Select value={filters.severity} onValueChange={(value) => handleFilterChange('severity', value)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Severity" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Severity</SelectItem>
                                <SelectItem value="low">Low</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="high">High</SelectItem>
                                <SelectItem value="critical">Critical</SelectItem>
                            </SelectContent>
                        </Select>

                        <Input
                            type="date"
                            placeholder="From Date"
                            value={filters.dateFrom}
                            onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
                        />

                        <Input
                            type="date"
                            placeholder="To Date"
                            value={filters.dateTo}
                            onChange={(e) => handleFilterChange('dateTo', e.target.value)}
                        />
                    </div>
                </CardContent>
            </Card>

            {/* Audit Log Table */}
            <Card className="neu-card">
                <CardHeader>
                    <CardTitle>Audit Trail ({filteredLogs.length} records)</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>
                                        <div className="flex items-center gap-2">
                                            <Clock className="w-4 h-4" />
                                            Date & Time
                                        </div>
                                    </TableHead>
                                    <TableHead>
                                        <div className="flex items-center gap-2">
                                            <User className="w-4 h-4" />
                                            User
                                        </div>
                                    </TableHead>
                                    <TableHead>Action</TableHead>
                                    <TableHead>Entity</TableHead>
                                    <TableHead>Description</TableHead>
                                    <TableHead>Severity</TableHead>
                                    <TableHead>IP Address</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading ? (
                                    <TableRow>
                                        <TableCell colSpan={7} className="text-center py-8">
                                            Loading audit logs...
                                        </TableCell>
                                    </TableRow>
                                ) : filteredLogs.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                                            No audit logs found matching your filters
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredLogs.map((log) => (
                                        <TableRow key={log.id} className="hover:bg-gray-50">
                                            <TableCell className="font-mono text-sm">
                                                {format(new Date(log.created_date), 'MMM dd, yyyy HH:mm:ss')}
                                            </TableCell>
                                            <TableCell>
                                                <div>
                                                    <div className="font-medium">{log.user_name || 'Unknown'}</div>
                                                    <div className="text-sm text-gray-500">{log.user_email}</div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    {getActionIcon(log.action)}
                                                    <span className="capitalize">{log.action}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div>
                                                    <div className="font-medium">{log.entity_type || 'System'}</div>
                                                    {log.entity_name && (
                                                        <div className="text-sm text-gray-500">{log.entity_name}</div>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell className="max-w-xs">
                                                <div className="truncate" title={log.description}>
                                                    {log.description}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge className={getSeverityColor(log.severity)}>
                                                    {log.severity}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="font-mono text-sm">
                                                {log.ip_address || 'N/A'}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}