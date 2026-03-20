'use client';

import * as React from 'react';
import { cn } from "@/shared/lib/utils";

interface StaffStats {
    id: string;
    name: string | null;
    hours: number;
}

interface FairnessChartProps {
    stats: StaffStats[];
    avgHours: number;
}

export function FairnessChart({ stats, avgHours }: FairnessChartProps) {
    const maxHours = Math.max(...stats.map(s => s.hours), 40); // Baseline at 40h

    return (
        <div className="space-y-6">
            <div className="space-y-4">
                {stats.map((staff) => {
                    const percentage = (staff.hours / maxHours) * 100;
                    const diffFromAvg = staff.hours - avgHours;
                    const isOver = diffFromAvg > 5;
                    const isUnder = diffFromAvg < -5;

                    return (
                        <div key={staff.id} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs font-semibold">
                                <span className="text-sm">{staff.name || 'Unknown Staff'}</span>
                                <div className="flex items-center gap-2">
                                    <span className={cn(
                                        "px-1.5 py-0.5 rounded",
                                        isOver ? "bg-amber-100 text-amber-700" :
                                        isUnder ? "bg-blue-100 text-blue-700" :
                                        "bg-muted text-muted-foreground"
                                    )}>
                                        {staff.hours.toFixed(1)}h
                                    </span>
                                </div>
                            </div>
                            <div className="h-2 w-full bg-muted rounded-full overflow-hidden relative">
                                {/* Average Marker */}
                                <div 
                                    className="absolute h-full w-0.5 bg-foreground/20 z-10" 
                                    style={{ left: `${(avgHours / maxHours) * 100}%` }}
                                    title={`Average: ${avgHours.toFixed(1)}h`}
                                />
                                
                                <div 
                                    className={cn(
                                        "h-full rounded-full transition-all duration-500 ease-out",
                                        isOver ? "bg-amber-500" :
                                        isUnder ? "bg-blue-500" :
                                        "bg-primary"
                                    )}
                                    style={{ width: `${percentage}%` }}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="flex items-center gap-6 pt-4 border-t text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                <div className="flex items-center gap-1.5">
                    <div className="h-2 w-2 rounded-full bg-primary" />
                    <span>Balanced</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <div className="h-2 w-2 rounded-full bg-amber-500" />
                    <span>Overworked</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <div className="h-2 w-2 rounded-full bg-blue-500" />
                    <span>Under-hours</span>
                </div>
                <div className="flex items-center gap-1.5 ml-auto">
                    <div className="h-3 w-0.5 bg-foreground/20" />
                    <span>Avg {avgHours.toFixed(1)}h</span>
                </div>
            </div>
        </div>
    );
}
