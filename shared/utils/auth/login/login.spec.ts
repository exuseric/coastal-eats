import {ROLES} from '@/shared/constants/auth.constants';
import {CREDENTIALS} from '@/shared/constants/test-credentials';
import {describe, expect, it} from 'vitest';
import {login} from '.';
import {isAPIError} from 'better-auth/api';


const testLogin = async (email: string, password: string) => {
    try {
        const {user} = await login(email, password);
        return {user};
    } catch (error) {
        if (isAPIError(error)) {
            return {user: null};
        }
        return {user: null};
    }
}
describe('Login Test Cases', () => {
    it('admin logs in and has role=admin', async () => {
        const {user} = await testLogin(CREDENTIALS.admin.email, CREDENTIALS.admin.password);
        if (!user) throw new Error('Login failed');
        expect(user.role).toBe(ROLES.admin);
    });

    it('manager logs in and has role=manager', async () => {
        const {user} = await testLogin(CREDENTIALS.mgrSf.email, CREDENTIALS.mgrSf.password);
        if (!user) throw new Error('Login failed');

        expect(user.role).toBe(ROLES.manager);
    });

    it('staff logs in and has role=staff', async () => {
        const {user} = await testLogin(CREDENTIALS.alex.email, CREDENTIALS.alex.password);
        if (!user) throw new Error('Login failed');

        expect(user.role).toBe('staff');
    });

    it('user logs in and is not signed up', async () => {
        const {user} = await testLogin(CREDENTIALS.notSignedUp.email, CREDENTIALS.notSignedUp.password);

        expect(user).toBeNull();
    });
});