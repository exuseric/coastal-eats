import { z } from 'zod';

export const shiftSchema = z.object({
    locationId: z.string().min(1, 'Location is required'),
    skillId: z.string().nullable(),
    startTime: z.string().refine((val) => !isNaN(Date.parse(val)), {
        message: 'Invalid start time',
    }),
    endTime: z.string().refine((val) => !isNaN(Date.parse(val)), {
        message: 'Invalid end time',
    }),
    headcountNeeded: z.number().int().min(1),
}).refine((data) => {
    const start = new Date(data.startTime);
    const end = new Date(data.endTime);
    return end > start;
}, {
    message: 'End time must be after start time',
    path: ['endTime'],
});

export type ShiftFormValues = z.infer<typeof shiftSchema>;
