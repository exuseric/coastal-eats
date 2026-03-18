import {ReactNode} from 'react';


export default function AuthLayout({children}:{children: ReactNode}) {
    return (
        <main className="min-h-screen flex items-center justify-center" id="main">
            {children}
        </main>
    );
}