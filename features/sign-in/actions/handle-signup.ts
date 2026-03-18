'use server';
import {signUp} from '@/shared/utils/auth/sign-up';
import {redirect} from 'next/navigation';
import {AUTH_URL} from '@/shared/constants/auth.constants';
import {isAPIError} from 'better-auth/api';


export const handleSignUp = async (
    _prev: { error: string } | null,
    data: FormData
) => {
    const name = data.get('name') as string;
    const email = data.get('email') as string;
    const password = data.get('password') as string;

    try {
        await signUp({
            name,
            email,
            password,
        });
    } catch (error) {
        if (isAPIError(error)) {
            return {error: error.message || 'Invalid email or password'};
        }
        return {error: 'Something went wrong. Please try again.'};
    }

    redirect(AUTH_URL.onSuccessfulSignIn);
};