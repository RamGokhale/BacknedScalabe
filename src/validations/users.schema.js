import { z } from "zod";
import { PAGINATION } from "../config/constants.js";

// WHAT: Input contracts for the users explorer (query string and URL params).
// WHY: Pagination is always bounded, so nobody can request 1M rows in one call.

const SEARCH_MAX = 100;

export const listUsersQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(PAGINATION.MAX_LIMIT).default(PAGINATION.DEFAULT_LIMIT),
  cursor: z.coerce.number().int().positive().optional(),
  search: z.string().trim().max(SEARCH_MAX).optional()
});

export const userIdParamSchema = z.object({
  id: z.coerce.number().int().positive()
});
