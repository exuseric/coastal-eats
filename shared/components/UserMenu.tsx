'use client';

import {UserAvatar} from '@/shared/components/UserAvatar';
import {useSession} from '@/lib/auth';
import Link from 'next/link';
import {AUTH_URL} from '@/shared/constants/auth.constants';
import {signOut} from '@/shared/utils/auth/sign-out';


export function UserMenu() {
    const {data, isPending} = useSession();
    return (
        <details className="relative">
            <summary
                className="flex items-center gap-2 rounded-full p-1 list-none cursor-pointer hover:bg-surface-container transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 [&::-webkit-details-marker]:hidden">
                {!isPending && (
                    data ? (
                        <UserAvatar name={data?.user.name}/>
                    ) : (
                        <Link href={AUTH_URL.signIn} className="btn btn-filled">
                            Sign In
                        </Link>
                    )
                )}
                <svg
                    className="h-4 w-4 text-on-surface-variant transition-transform duration-200 details-open:rotate-180"
                    fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/>
                </svg>
            </summary>

             {/*Invisible backdrop to catch outside clicks*/}
            <label
                onClick={(e) => (e.currentTarget.closest('details') as HTMLDetailsElement).removeAttribute('open')}
                className="fixed inset-0 z-10 cursor-default"
            />

            <div
                className="absolute right-0 top-full mt-2 z-20 w-64 rounded-sm bg-surface-container py-2 shadow-level-3 ring-1 ring-outline-variant">
                <div className="px-4 py-3 border-b border-outline-variant">
                    <p className="text-sm font-semibold text-on-surface truncate">{data?.user.name}</p>
                    <p className="text-xs text-on-surface-variant truncate">{data?.user.email}</p>
                    <span
                        className="mt-1 inline-flex items-center rounded-full bg-secondary-container px-2 py-0.5 text-xs font-medium text-on-secondary-container capitalize">
                        {data?.user.role}
                    </span>
                </div>

                <div className="py-1">
                    {/* LINKs */}
                    <button
                        onClick={async e => await signOut()}
                        className="btn btn-text w-full"
                    >
                        Sign Out
                    </button>
                </div>
            </div>
        </details>
    );
}