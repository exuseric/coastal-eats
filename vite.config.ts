import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { config } from 'dotenv'

config()

export default defineConfig({
    resolve: {
        tsconfigPaths: true
    },
    test: {
        env: {
            DATABASE_URL: process.env.DATABASE_URL!,
            BETTER_AUTH_URL: process.env.BETTER_AUTH_URL!,
            BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET!,
        },
    },
    plugins: [react()]
})