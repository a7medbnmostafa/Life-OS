import { z } from "zod";

export const lifeVisionItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  targetDate: z.date(),
  progress: z.number().min(0).max(100),
  createdAt: z.date(),
});

export type LifeVisionItem = z.infer<typeof lifeVisionItemSchema>;

// List schema — array of item schema
export const lifeVisionListSchema = lifeVisionItemSchema.array();

export type LifeVisionList = z.infer<typeof lifeVisionListSchema>;