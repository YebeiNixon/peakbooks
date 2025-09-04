import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import PurchaseOrderForm from './PurchaseOrderForm';
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from 'date-fns';

export default function PurchaseOrdersTab({ purchaseOrders = [], suppliers = [], items = [], onRefresh, isLoading }) {
    const [showForm, setShowForm] = useState(false);
    const [editingPO, setEditingPO] = useState(null);

    const handleCreateNew = () => {
        setEditingPO(null);
        setShowForm(true);
    };

    const handleEdit = (po) => {
        setEditingPO(po);
        setShowForm(true);
    };

    const handleSuccess = () => {
        setShowForm(false);
        setEditingPO(null);
        onRefresh();
    };

    const handleCancel = () => {
        setShowForm(false);
        setEditingPO(null);
    };

    const sortedPOs = useMemo(() => {
        return [...purchaseOrders].sort((a, b) => new Date(b.order_date) - new Date(a.order_date));
    }, [purchaseOrders]);

    if (showForm) {
        return <PurchaseOrderForm 
                    po={editingPO} 
                    suppliers={suppliers} 
                    items={items} 
                    onSuccess={handleSuccess} 
                    onCancel={handleCancel} 
                />;
    }

    return (
        <Card className="neu-card border-none shadow-none">
            <CardHeader>
                <div className="flex justify-between items-center">
                    <CardTitle>Purchase Orders</CardTitle>
                    <Button onClick={handleCreateNew}>
                        <Plus className="mr-2 h-4 w-4" /> New PO
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <Skeleton className="h-48 w-full" />
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>PO Number</TableHead>
                                <TableHead>Supplier</TableHead>
                                <TableHead>Order Date</TableHead>
                                <TableHead>Total</TableHead>
                                <TableHead>Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {sortedPOs.length > 0 ? sortedPOs.map(po => (
                                <TableRow key={po.id} onClick={() => handleEdit(po)} className="cursor-pointer">
                                    <TableCell>{po.po_number}</TableCell>
                                    <TableCell>{po.supplier_name}</TableCell>
                                    <TableCell>{format(new Date(po.order_date), 'PPP')}</TableCell>
                                    <TableCell>{po.total_amount?.toLocaleString()}</TableCell>
                                    <TableCell><Badge className="capitalize">{po.status}</Badge></TableCell>
                                </TableRow>
                            )) : (
                                <TableRow>
                                    <TableCell colSpan="5" className="text-center">No purchase orders found.</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    );
}