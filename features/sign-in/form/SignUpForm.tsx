'use client';
import {useForm} from '@tanstack/react-form-nextjs';
import {signUpSchema, SignUpSchema} from '@/features/sign-in/schema';
import {FormInput} from '@/shared/components/FormField';
import {startTransition, useActionState} from 'react';
import {handleSignUp} from '@/features/sign-in/actions/handle-signup';


export function SignUpForm() {
    const [state, action, isPending] = useActionState(handleSignUp, null);

    const form = useForm({
        defaultValues: {
            name: '',
            email: '',
            password: ''
        } satisfies SignUpSchema,
        validators: {
            onBlur: signUpSchema
        },
        onSubmit: async ({value}) => {
            const formData = new FormData();
            formData.set('name', value.name);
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
            <form.Field name="name">
                {field => (
                    <FormInput
                        field={field}
                        label="Full Name"
                        type="text"
                        placeholder="John Doe"
                        inputMode="text"
                    />
                )}
            </form.Field>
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
                    <FormInput field={field} label="Password" type="password" placeholder="*****"/>
                )}
            </form.Field>
            <button type="submit" className="btn btn-filled-tonal w-full" disabled={isPending || !form.state.canSubmit}>
                {isPending ? 'Creating Account…' : 'Create Account'}
            </button>
        </form>
    );
}