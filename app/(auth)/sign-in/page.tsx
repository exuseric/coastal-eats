import {SignUp} from '@/features/sign-in/SignUp';
import {SITE_NAME} from '@/shared/constants/content.constants';


export default function SignUpPage() {
    return (
        <section className="p-4 flex flex-col-between items-center gap-y-8">
            <div className="min-h-[70dvh] flex-col-center">
                <SignUp/>
            </div>
            <p className="text-center text-xs">
                &copy;2026 {SITE_NAME}. All rights reserved.
            </p>
        </section>
    )
        ;
}