import { z } from "zod";

export const listUsersQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.coerce.number().int().positive().optional(),
  search: z.string().trim().max(100).optional()
});

export const userIdParamSchema = z.object({
  id: z.coerce.number().int().positive()
});
