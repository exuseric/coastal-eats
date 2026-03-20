'use client';

import * as React from 'react';
import { Check, ChevronsUpDown, MapPin } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu';
import { cn } from '@/shared/lib/utils';

interface Location {
    id: string;
    name: string;
    timezone: string;
}

interface LocationSelectorProps {
    locations: Location[];
    selectedLocationId: string | null;
    onLocationChange: (locationId: string) => void;
    className?: string;
}

export function LocationSelector({
    locations,
    selectedLocationId,
    onLocationChange,
    className,
}: LocationSelectorProps) {
    const selectedLocation = locations.find((l) => l.id === selectedLocationId);

    return (
        <div className={cn('flex items-center gap-2', className)}>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        variant="outline"
                        role="combobox"
                        className="w-[200px] justify-between h-9 px-3"
                    >
                        <div className="flex items-center gap-2 truncate">
                            <MapPin className="h-4 w-4 text-muted-foreground shrink-0" />
                            <span className="truncate">
                                {selectedLocation ? selectedLocation.name : 'Select location...'}
                            </span>
                        </div>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-[200px]">
                    {locations.map((location) => (
                        <DropdownMenuItem
                            key={location.id}
                            onSelect={() => onLocationChange(location.id)}
                            className="flex items-center justify-between"
                        >
                            <span className="truncate">{location.name}</span>
                            {selectedLocationId === location.id && (
                                <Check className="h-4 w-4 shrink-0 opacity-100" />
                            )}
                        </DropdownMenuItem>
                    ))}
                    {locations.length === 0 && (
                        <div className="px-2 py-4 text-center text-sm text-muted-foreground">
                            No locations assigned
                        </div>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
}
