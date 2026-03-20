'use client';

import * as React from 'react';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/shared/components/ui/table";
import { Badge } from "@/shared/components/ui/badge";
import { AlertTriangle, AlertCircle, Info } from "lucide-react";
import { cn } from "@/shared/lib/utils";

// interface ComplianceViolation {
//     code: string;
//     staffId: string;
//     staffName: string;
//     message: string;
//     severity: 'high' | 'medium' | 'low';
// }

interface ComplianceTableProps {
    violations: ComplianceViolation[];
}

export function ComplianceTable({ violations }: ComplianceTableProps) {
    if (violations.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 text-center bg-muted/20 rounded-2xl border-2 border-dashed">
                <div className="bg-green-100 p-3 rounded-full mb-3">
                    <CheckCircle2 className="h-6 w-6 text-green-600" />
                </div>
                <h4 className="font-semibold">Full Compliance</h4>
                <p className="text-sm text-muted-foreground">No violations detected for this week.</p>
            </div>
        );
    }

    return (
        <div className="border rounded-xl overflow-hidden">
            <Table>
                <TableHeader>
                    <TableRow className="bg-muted/50">
                        <TableHead className="w-[200px]">Staff Member</TableHead>
                        <TableHead>Violation</TableHead>
                        <TableHead className="w-[100px]">Severity</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {violations.map((v, i) => (
                        <TableRow key={i} className="hover:bg-muted/30 transition-colors">
                            <TableCell className="font-medium">{v.staffName}</TableCell>
                            <TableCell>
                                <div className="flex flex-col gap-1">
                                    <span className="text-sm">{v.message}</span>
                                    <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-tight">
                                        Code: {v.code.replace(/_/g, ' ')}
                                    </span>
                                </div>
                            </TableCell>
                            <TableCell>
                                <Badge 
                                    variant="outline" 
                                    className={cn(
                                        "text-[10px] font-black uppercase tracking-tighter",
                                        v.severity === 'high' ? "bg-red-50 text-red-600 border-red-200" :
                                        v.severity === 'medium' ? "bg-amber-50 text-amber-600 border-amber-200" :
                                        "bg-blue-50 text-blue-600 border-blue-200"
                                    )}
                                >
                                    {v.severity}
                                </Badge>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}

import { CheckCircle2 } from "lucide-react";
import {ComplianceViolation} from '@/data/services/manager-service/manager.service';