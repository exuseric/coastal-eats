import Link from 'next/link';
import {SITE_NAME} from '@/shared/constants/content.constants';
import {UserMenu} from '@/shared/components/UserMenu';
import {AUTH_URL} from '@/shared/constants/auth.constants';
import {getSession} from '@/lib/auth';


export async function Header() {
    const session = await getSession();
    console.log({session});
    return (
        <header className="sticky top-0 z-50 w-full bg-surface-container-highest">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                <Link href="/" className="flex items-center gap-2">
                    <span className="text-xl font-bold tracking-tight text-primary">{SITE_NAME}</span>
                </Link>

                <nav className="flex items-center gap-4">
                    {/* Links */}

                    {!session ? (
                        <Link href={AUTH_URL.signIn} className="btn btn-filled">
                            Sign In
                        </Link>
                    ) : (
                        <UserMenu/>
                    )}
                </nav>
            </div>
        </header>
    );
}