"use client";

import { NextIntlClientProvider } from "next-intl";

/**
 * I18nRoot — provides the i18n context via NextIntlClientProvider.
 *
 * The <html lang> and <html dir> attributes are set server-side in
 * the RootLayout, so this component only provides the client-side
 * locale context for useLocale() and other next-intl hooks.
 */
export const I18nRoot = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  return (
    <NextIntlClientProvider>
      {children}
    </NextIntlClientProvider>
  );
};

export default I18nRoot;