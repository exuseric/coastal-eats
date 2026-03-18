'use server';
import {login} from '@/shared/utils/auth/login';
import {redirect} from 'next/navigation';
import {AUTH_URL} from '@/shared/constants/auth.constants';
import {isAPIError} from 'better-auth/api';


export const handleLogin = async (
    _prev: { error: string } | null,
    data: FormData
) => {
    const email = data.get('email') as string;
    const password = data.get('password') as string;

    try {
        await login(email, password);
    } catch (error) {
        if (isAPIError(error)) {
            return {error: error.message || 'Invalid email or password'};
        }
        return {error: 'Something went wrong. Please try again.'};
    }

    redirect(AUTH_URL.onSuccessfulSignIn);
};