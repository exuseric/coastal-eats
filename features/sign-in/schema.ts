import {z} from 'zod';


export const signInSchema = z.object({
    email: z.email("Invalid email address."),
    password: z.string().min(8, "Password must be at least 8 characters long."),
});

export const signUpSchema = signInSchema.extend({
    name: z.string().min(2, "Name must be at least 2 characters long."),
})



export type SignInSchema = z.infer<typeof signInSchema>;
export type SignUpSchema = z.infer<typeof signUpSchema>;