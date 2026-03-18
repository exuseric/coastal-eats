import {SignUp} from '@/features/sign-in/SignUp';
import {Suspense} from 'react';


export default function SignUpPage() {

    return (
        <section className="p-4 flex flex-col-between items-center gap-y-8">
            <div className="flex-col-center gap-y-4">
                <Suspense fallback={<div>Loading...</div>}>
                    <SignUp/>
                </Suspense>
            </div>
        </section>
    );
}