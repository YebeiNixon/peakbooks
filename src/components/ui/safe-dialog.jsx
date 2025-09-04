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

// Safe Dialog component that ensures proper nesting
export function SafeDialog({ 
    open, 
    onOpenChange, 
    title, 
    description, 
    children, 
    footer,
    className = "",
    trigger = null
}) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
            <DialogContent className={className}>
                {(title || description) && (
                    <DialogHeader>
                        {title && <DialogTitle>{title}</DialogTitle>}
                        {description && <DialogDescription>{description}</DialogDescription>}
                    </DialogHeader>
                )}
                <div className="dialog-body">
                    {children}
                </div>
                {footer && (
                    <DialogFooter>
                        {footer}
                    </DialogFooter>
                )}
            </DialogContent>
        </Dialog>
    );
}

// Hook for managing dialog state
export function useSafeDialog(defaultOpen = false) {
    const [isOpen, setIsOpen] = React.useState(defaultOpen);

    const openDialog = React.useCallback(() => setIsOpen(true), []);
    const closeDialog = React.useCallback(() => setIsOpen(false), []);
    const toggleDialog = React.useCallback(() => setIsOpen(prev => !prev), []);

    return {
        isOpen,
        openDialog,
        closeDialog,
        toggleDialog,
        setIsOpen
    };
}

// Higher-order component to wrap dialogs safely
export function withSafeDialog(WrappedComponent) {
    return function SafeDialogWrapper(props) {
        return (
            <div className="dialog-wrapper">
                <WrappedComponent {...props} />
            </div>
        );
    };
}