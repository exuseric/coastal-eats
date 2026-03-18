import {ReactNode} from 'react';
import {SITE_NAME} from '@/shared/constants/content.constants';


export default function AuthLayout({children}:{children: ReactNode}) {
    return (
        <main className="min-h-screen flex-col-center w-full" id="main">
            {children}
            <p className="text-center text-xs">
                &copy;2026 {SITE_NAME}. All rights reserved.
            </p>
        </main>
    );
}