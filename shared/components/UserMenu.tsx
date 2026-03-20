'use client';

import {UserAvatar} from '@/shared/components/UserAvatar';
import {useSession} from '@/lib/auth';
import {signOut} from '@/shared/utils/auth/sign-out';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu"
import { ChevronDown, LogOut, User } from "lucide-react"


export function UserMenu() {
    const {data, isPending} = useSession();

    if (isPending) {
        return <div className="h-8 w-8 animate-pulse rounded-full bg-muted" />;
    }

    if (!data?.user) return null;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-full p-1 hover:bg-muted transition-colors focus:outline-none focus:ring-2 focus:ring-ring/20">
                    <UserAvatar name={data.user.name ?? ''}/>
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                        <p className="text-sm font-semibold leading-none">{data.user.name}</p>
                        <p className="text-xs leading-none text-muted-foreground">{data.user.email}</p>
                        <span className="mt-2 w-fit rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground capitalize">
                            {data.user.role}
                        </span>
                    </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                    <button className="w-full cursor-pointer flex items-center gap-2">
                        <User className="h-4 w-4" />
                        <span>Profile Settings</span>
                    </button>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                    onSelect={async () => await signOut()}
                    className="text-destructive focus:text-destructive cursor-pointer"
                >
                    <LogOut className="h-4 w-4 mr-2" />
                    <span>Sign Out</span>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}