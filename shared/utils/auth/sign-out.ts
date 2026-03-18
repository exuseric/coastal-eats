"use server"

import {auth} from '@/auth.config';
import {headers} from 'next/headers';

export const signOut = async() => await auth.api.signOut({
    headers: await headers()
})