import React from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";

// This is a wrapper component to ensure proper Dialog structure
export function FixedDialog({ 
    open, 
    onOpenChange, 
    title, 
    description, 
    children, 
    footer,
    className = ""
}) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className={className}>
                {title && (
                    <DialogHeader>
                        <DialogTitle>{title}</DialogTitle>
                        {description && (
                            <DialogDescription>{description}</DialogDescription>
                        )}
                    </DialogHeader>
                )}
                {children}
                {footer && (
                    <DialogFooter>
                        {footer}
                    </DialogFooter>
                )}
            </DialogContent>
        </Dialog>
    );
}

// Alternative controlled dialog hook
export function useDialog() {
    const [isOpen, setIsOpen] = React.useState(false);

    const openDialog = () => setIsOpen(true);
    const closeDialog = () => setIsOpen(false);
    const toggleDialog = () => setIsOpen(!isOpen);

    return {
        isOpen,
        openDialog,
        closeDialog,
        toggleDialog,
        setIsOpen
    };
}