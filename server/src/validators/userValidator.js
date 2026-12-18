const { z } = require('zod');

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    title: z.string().trim().min(2).max(80).optional(),
    department: z.string().trim().min(2).max(80).optional(),
    themePreference: z.enum(['light', 'dark', 'system']).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one profile field must be provided',
  });

const changePasswordSchema = z
  .object({
    currentPassword: z.string({ required_error: 'Current password is required' }).min(1),
    newPassword: z
      .string({ required_error: 'New password is required' })
      .min(8, 'New password must be at least 8 characters')
      .max(128, 'Password cannot exceed 128 characters'),
    confirmNewPassword: z.string({ required_error: 'Please confirm your new password' }),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: 'New passwords do not match',
    path: ['confirmNewPassword'],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from current password',
    path: ['newPassword'],
  });

module.exports = { updateProfileSchema, changePasswordSchema };
