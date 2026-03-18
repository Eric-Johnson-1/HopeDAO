import { getRequestConfig } from 'next-intl/server';

/**
 * next-intl request configuration.
 *
 * Loads the appropriate message catalog based on the current locale.
 * Defaults to English if the requested locale is not found.
 */
export default getRequestConfig(async ({ requestLocale }) => {
    const locale = (await requestLocale) ?? 'en';

    try {
        const messages = (await import(`../messages/${locale}.json`)).default;
        return { locale, messages };
    } catch {
        // Fallback to English
        const messages = (await import('../messages/en.json')).default;
        return { locale: 'en', messages };
    }
});
