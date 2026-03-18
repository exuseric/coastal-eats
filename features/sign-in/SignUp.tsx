'use client';

import {SignInForm} from '@/features/sign-in/form/SignInForm';
import {useSearchParams} from 'next/navigation';
import Link from 'next/link';
import {AUTH_URL, SIGNUP_URL_PARAM} from '@/shared/constants/auth.constants';
import {SignUpForm} from '@/features/sign-in/form/SignUpForm';


export function SignUp() {
    const searchParams = useSearchParams();
    const param = searchParams.get('action');

    const isSignUp = param === SIGNUP_URL_PARAM.signup;
    console.log({param});

    const linkLabel = isSignUp ? 'Already have an account?' : 'Create an account';
    const query = isSignUp ? null : {action: SIGNUP_URL_PARAM.signup};
    return (
        <>
            {isSignUp ? (
                <SignUpForm/>
            ) : (
                <SignInForm/>
            )}

            <div className="flex-col-center py-3 px-4 w-full text-center btn btn-text">
                <Link href={{
                    pathname: AUTH_URL.signIn,
                    query
                }}>
                    {linkLabel}
                </Link>
            </div>
        </>
    );
}