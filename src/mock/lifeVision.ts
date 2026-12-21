/**
 * Mock Data — Life Vision domain.
 *
 * Centralized, typed, deterministic mock data used ONLY by the Mock Transport
 * layer. UI components and feature services never import from here directly.
 *
 * All timestamps are deterministic (no random generation) so development and
 * tests are predictable. IDs, dates, statuses, and relationships are realistic
 * but fictitious.
 */
import { z } from "zod";
import {
  lifeVisionItemSchema,
  lifeVisionListSchema,
  type LifeVisionItem,
} from "../shared/types/lifeVision";

/**
 * Deterministic mock life-vision items.
 *
 * createdAt / targetDate use fixed ISO dates so the same data is returned on
 * every request, regardless of when the app runs.
 */
export const mockLifeVisionItems: LifeVisionItem[] = lifeVisionListSchema.parse(
  [
    {
      id: "lv-001",
      title: "Write my first book",
      description: "Complete a 300-page manuscript and publish it.",
      targetDate: new Date("2026-12-31T23:59:59.999Z"),
      progress: 45,
      createdAt: new Date("2026-01-15T09:00:00Z"),
    },
    {
      id: "lv-002",
      title: "Learn Arabic",
      description: "Reach conversational proficiency in Modern Standard Arabic.",
      targetDate: new Date("2026-06-30T23:59:59.999Z"),
      progress: 12,
      createdAt: new Date("2026-02-01T10:30:00Z"),
    },
    {
      id: "lv-003",
      title: "Read 12 books",
      description: "One book per month throughout 2026.",
      targetDate: new Date("2026-12-31T23:59:59.999Z"),
      progress: 0,
      createdAt: new Date("2026-01-10T14:15:00Z"),
    },
  ]
);

/**
 * Mock payload accepted when creating a life-vision item.
 * Excludes server-generated fields (id, createdAt).
 */
export const mockLifeVisionCreateSchema = lifeVisionItemSchema
  .omit({ id: true, createdAt: true })
  .strict();

export type MockLifeVisionCreate = z.infer<
  typeof mockLifeVisionCreateSchema
>;
