'use client';

import * as React from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/components/ui/select";

interface LocationFilterProps {
    locations: { id: string; name: string }[];
    defaultLocationId?: string;
}

export function LocationFilter({ locations, defaultLocationId }: LocationFilterProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const handleLocationChange = (id: string) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set('locationId', id);
        router.push(`${pathname}?${params.toString()}`);
    };

    return (
        <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Filter by Location:</span>
            <Select 
                defaultValue={searchParams.get('locationId') || defaultLocationId} 
                onValueChange={handleLocationChange}
            >
                <SelectTrigger className="w-[200px] h-9 bg-background font-medium">
                    <SelectValue placeholder="Select location" />
                </SelectTrigger>
                <SelectContent>
                    {locations.map(loc => (
                        <SelectItem key={loc.id} value={loc.id}>{loc.name}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}
