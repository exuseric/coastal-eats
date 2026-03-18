'use client';
import {useForm} from '@tanstack/react-form-nextjs';
import {handleLogin} from '@/features/sign-in/actions/handle-login';
import {SignInSchema, signInSchema} from '@/features/sign-in/schema';
import {FormInput} from '@/shared/components/FormField';
import {startTransition, useActionState} from 'react';
import Link from 'next/link';
import {AUTH_URL} from '@/shared/constants/auth.constants';


export function SignInForm() {
    const [state, action, isPending] = useActionState(handleLogin, null);

    const form = useForm({
        defaultValues: {
            email: '',
            password: ''
        } satisfies SignInSchema,
        validators: {
            onBlur: signInSchema
        },
        onSubmit: async ({value}) => {
            const formData = new FormData();
            formData.set('email', value.email);
            formData.set('password', value.password);
            startTransition(() => action(formData));
        }
    });
    return (
        <form
            className="bg-surface-container text-on-container rounded-xs w-full max-w-md p-8 flex-col-start gap-4"
            onSubmit={async e => {
                e.preventDefault();
                form.handleSubmit();
            }}
        >
            {state?.error && (
                <p role="alert" className="text-sm bg-error-container/10 text-on-error-container rounded px-3 py-2">
                    {state.error}
                </p>
            )}
            <form.Field name="email">
                {field => (
                    <FormInput
                        field={field}
                        label="Email"
                        type="email"
                        placeholder="name@example.com"
                        inputMode="email"
                    />
                )}
            </form.Field>
            <form.Field name="password">
                {field => (
                    <FormInput field={field} label="Password" type="password" placeholder="*****" />
                )}
            </form.Field>
            <button type="submit" className="btn btn-filled" disabled={isPending || !form.state.canSubmit}>
                {isPending ? 'Logging in…' : 'Login'}
            </button>
            <div className="flex-col-center py-3 px-4">
                <Link href={{
                    pathname: AUTH_URL.signIn,
                    query: {signup: 'true'}
                }}>
                    Sign Up
                </Link>
            </div>
        </form>
    );
}