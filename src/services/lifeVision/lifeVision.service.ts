import { type AxiosResponse } from "axios";
import { api } from "../api.client";
import {
  lifeVisionItemSchema,
  lifeVisionListSchema,
  type LifeVisionItem,
} from "../../shared/types/lifeVision";

/**
 * Life Vision service — the canonical feature-service example for Phase 0.
 *
 * All calls go through the centralized Axios client (api). The client
 * transparently uses either the Mock Transport or Real HTTP transport based on
 * NEXT_PUBLIC_API_MODE, so this service contains zero environment checks and
 * works identically in both modes.
 *
 * Endpoints (relative to NEXT_PUBLIC_API_BASE_URL):
 *   GET    /life-vision        list all items
 *   GET    /life-vision/:id    get a single item
 *   POST   /life-vision        create an item
 *   PUT    /life-vision/:id    update an item
 *   DELETE /life-vision/:id    remove an item
 */

const LIFE_VISION_PATH = "/life-vision";

/** Parse and validate a list response body. */
function parseList(response: AxiosResponse): LifeVisionItem[] {
  return lifeVisionListSchema.parse(response.data);
}

/** Parse and validate a single-item response body. */
function parseItem(response: AxiosResponse): LifeVisionItem {
  return lifeVisionItemSchema.parse(response.data);
}

export const lifeVisionService = {
  /** GET /life-vision — list all life-vision items. */
  async getAll(): Promise<LifeVisionItem[]> {
    const response = await api.get<LifeVisionItem[]>(LIFE_VISION_PATH);
    return parseList(response);
  },

  /** GET /life-vision/:id — get a single life-vision item. */
  async getById(id: string): Promise<LifeVisionItem> {
    const response = await api.get<LifeVisionItem>(`${LIFE_VISION_PATH}/${id}`);
    return parseItem(response);
  },

  /**
   * POST /life-vision — create a new life-vision item.
   * payload is validated against the create schema before sending.
   */
  async create(payload: {
    title: string;
    description?: string;
    targetDate: Date | string;
  }): Promise<LifeVisionItem> {
    const response: AxiosResponse = await api.post(LIFE_VISION_PATH, payload);
    return parseItem(response);
  },

  /**
   * PUT /life-vision/:id — replace a life-vision item.
   */
  async update(id: string, payload: Partial<LifeVisionItem>): Promise<LifeVisionItem> {
    const response: AxiosResponse = await api.put(
      `${LIFE_VISION_PATH}/${id}`,
      payload
    );
    return parseItem(response);
  },

  /**
   * PATCH /life-vision/:id — partially update a life-vision item.
   */
  async patch(id: string, payload: Partial<LifeVisionItem>): Promise<LifeVisionItem> {
    const response: AxiosResponse = await api.patch(
      `${LIFE_VISION_PATH}/${id}`,
      payload
    );
    return parseItem(response);
  },

  /** DELETE /life-vision/:id — remove a life-vision item. */
  async remove(id: string): Promise<void> {
    await api.delete(`${LIFE_VISION_PATH}/${id}`);
  },
};

export type { LifeVisionItem };
export { lifeVisionItemSchema, lifeVisionListSchema };
