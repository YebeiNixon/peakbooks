import React, { useState, useEffect } from 'react';
import { User } from '@/api/entities';
import { Invoice } from '@/api/entities';
import { DocumentStorage } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Download } from 'lucide-react';
import { format } from 'date-fns';

export default function CustomerPortal() {
    const [user, setUser] = useState(null);
    const [invoices, setInvoices] = useState([]);
    const [documents, setDocuments] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const currentUser = await User.me();
                setUser(currentUser);

                // Assuming the customer's User entity email matches the client_email on the Invoice
                // And company_id on User matches Invoice company_id
                const customerInvoices = await Invoice.filter({ 
                    client_email: currentUser.email,
                    company_id: currentUser.company_id 
                });
                setInvoices(customerInvoices);

                // Fetch documents linked to this customer
                // This assumes the customer's user.id can be linked.
                // A better approach would be linking documents to a customer_id, and user to a customer_id.
                // For now, let's assume `linked_entity_id` could be the user's company_id for their main docs.
                const customerDocs = await DocumentStorage.filter({
                    linked_entity_type: 'Customer',
                    company_id: currentUser.company_id 
                    // This is a simplification. A real implementation would link user to a customer record.
                    // We'd need a way to get customer.id from user.
                });
                setDocuments(customerDocs);

            } catch (error) {
                console.error("Failed to load customer portal data:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, []);

    if (isLoading) {
        return <div>Loading customer portal...</div>;
    }

    if (!user) {
        return <div>Please log in to view your portal.</div>;
    }

    return (
        <div className="p-8 max-w-4xl mx-auto">
            <h1 className="text-3xl font-bold mb-2">Welcome, {user.full_name}</h1>
            <p className="text-gray-600 mb-8">Here you can view your invoices and shared documents.</p>

            <div className="space-y-8">
                <Card>
                    <CardHeader>
                        <CardTitle>Your Invoices</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Invoice #</TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Amount</TableHead>
                                    <TableHead>Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {invoices.map(invoice => (
                                    <TableRow key={invoice.id}>
                                        <TableCell>{invoice.invoice_number}</TableCell>
                                        <TableCell>{format(new Date(invoice.invoice_date), "PPP")}</TableCell>
                                        <TableCell>{invoice.currency} {invoice.total_amount?.toLocaleString()}</TableCell>
                                        <TableCell><span className="capitalize">{invoice.status}</span></TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Shared Documents</CardTitle>
                    </CardHeader>
                    <CardContent>
                       {documents.length > 0 ? (
                            <ul className="space-y-2">
                                {documents.map(doc => (
                                    <li key={doc.id} className="flex justify-between items-center p-2 border rounded-md">
                                        <span>{doc.document_name}</span>
                                        <Button asChild variant="outline" size="sm">
                                            <a href={doc.file_url} target="_blank" rel="noopener noreferrer">
                                                <Download className="mr-2 h-4 w-4" /> Download
                                            </a>
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-gray-500">No documents have been shared with you yet.</p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}