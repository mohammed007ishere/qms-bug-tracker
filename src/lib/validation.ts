import { z } from "zod";

export const itemTypes = ["bug", "enhancement"] as const;
export const severities = ["critical", "high", "medium", "low"] as const;
export const priorities = ["urgent", "high", "medium", "low"] as const;
export const statuses = [
  "open",
  "in_progress",
  "in_review",
  "resolved",
  "closed",
  "reopened",
] as const;

export const createBugSchema = z.object({
  system_id: z.coerce.number().int().positive(),
  type: z.enum(itemTypes).default("bug"),
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(200),
  description: z.string().trim().max(5000).optional().default(""),
  steps_to_reproduce: z.string().trim().max(5000).optional().default(""),
  expected_result: z.string().trim().max(2000).optional().default(""),
  actual_result: z.string().trim().max(2000).optional().default(""),
  severity: z.enum(severities).default("medium"),
  priority: z.enum(priorities).default("medium"),
  reporter: z.string().trim().max(120).optional().default(""),
  assignee: z.string().trim().max(120).optional().default(""),
});

export const updateBugSchema = z.object({
  type: z.enum(itemTypes).optional(),
  title: z.string().trim().min(3).max(200).optional(),
  description: z.string().trim().max(5000).optional(),
  steps_to_reproduce: z.string().trim().max(5000).optional(),
  expected_result: z.string().trim().max(2000).optional(),
  actual_result: z.string().trim().max(2000).optional(),
  severity: z.enum(severities).optional(),
  priority: z.enum(priorities).optional(),
  status: z.enum(statuses).optional(),
  reporter: z.string().trim().max(120).optional(),
  assignee: z.string().trim().max(120).optional(),
  root_cause: z.string().trim().max(5000).optional(),
  corrective_action: z.string().trim().max(5000).optional(),
  system_id: z.coerce.number().int().positive().optional(),
  note: z.string().trim().max(2000).optional(),
});

export const createSystemSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).optional().default(""),
});

export type CreateBugInput = z.infer<typeof createBugSchema>;
export type UpdateBugInput = z.infer<typeof updateBugSchema>;
