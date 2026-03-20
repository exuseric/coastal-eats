'use client';

import * as React from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from '@/shared/components/ui/dialog';
import { ShiftForm } from '@/features/scheduling/components/ShiftForm';
import type { ShiftFormValues } from '@/features/scheduling/schema';

interface ShiftDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    initialValues?: Partial<ShiftFormValues> & { id?: string };
    onSuccess?: () => void;
}

export function ShiftDialog({ open, onOpenChange, initialValues, onSuccess }: ShiftDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>{initialValues?.id ? 'Edit Shift' : 'Create New Shift'}</DialogTitle>
                    <DialogDescription>
                        Fill in the details for the shift. Click save when you're done.
                    </DialogDescription>
                </DialogHeader>
                <ShiftForm
                    initialValues={initialValues}
                    onSuccess={() => {
                        onSuccess?.();
                        onOpenChange(false);
                    }}
                    onCancel={() => onOpenChange(false)}
                />
            </DialogContent>
        </Dialog>
    );
}
