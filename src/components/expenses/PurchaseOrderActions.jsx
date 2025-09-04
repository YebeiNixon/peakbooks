import React, { useState } from 'react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, FileText, Edit, Trash2, Send, CheckSquare, XSquare } from "lucide-react";
import { useToast } from '@/components/ui/use-toast';
import { PurchaseOrder } from '@/api/entities';

export default function PurchaseOrderActions({ po, onEdit, onDelete, onSend, onMarkReceived, onRefresh }) {
    const [isSending, setIsSending] = useState(false);
    const { toast } = useToast();

    const handleSend = async () => {
        setIsSending(true);
        // Placeholder for sending email
        toast({ title: "Sending...", description: `Emailing PO #${po.po_number} to supplier.` });
        setTimeout(() => {
            setIsSending(false);
            toast({ title: "Email Sent!", description: `PO #${po.po_number} has been sent.` });
            onRefresh();
        }, 2000);
    };

    const handleMarkReceived = async () => {
        try {
            await PurchaseOrder.update(po.id, { status: 'received' });
            toast({ title: "Success", description: "Purchase Order marked as received." });
            onRefresh();
        } catch (error) {
            toast({ title: "Error", description: "Failed to update PO status.", variant: "destructive" });
        }
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-8 w-8 p-0 neu-button">
                    <MoreHorizontal className="h-4 w-4" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="neu-card">
                <DropdownMenuItem onClick={() => { /* Placeholder for View PDF */ }}>
                    <FileText className="mr-2 h-4 w-4" />
                    <span>View PDF</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onEdit(po)}>
                    <Edit className="mr-2 h-4 w-4" />
                    <span>Edit</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onDelete(po.id)}>
                    <Trash2 className="mr-2 h-4 w-4 text-red-500" />
                    <span className="text-red-500">Delete</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleSend} disabled={isSending}>
                    <Send className="mr-2 h-4 w-4" />
                    <span>{isSending ? 'Sending...' : 'Send to Supplier'}</span>
                </DropdownMenuItem>
                {po.status !== 'received' && (
                    <DropdownMenuItem onClick={handleMarkReceived}>
                        <CheckSquare className="mr-2 h-4 w-4 text-green-500" />
                        <span className="text-green-500">Mark as Received</span>
                    </DropdownMenuItem>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}