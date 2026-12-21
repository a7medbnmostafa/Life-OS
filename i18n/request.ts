/**
 * next-intl request configuration module (root entry).
 *
 * next-intl/plugin resolves this module (root i18n/request.ts takes
 * precedence over src/i18n/request.ts) and aliases next-intl/config to it.
 *
 * This file re-exports the single source of truth in src/i18n/request.ts so
 * there is only one place where locales/messages are defined.
 */
export { default } from "../src/i18n/request";
