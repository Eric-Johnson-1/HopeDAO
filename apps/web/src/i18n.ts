import { getRequestConfig } from 'next-intl/server';

/**
 * next-intl request configuration.
 *
 * Loads the appropriate message catalog based on the current locale.
 * Defaults to English if the requested locale is not found.
 */
export default getRequestConfig(async ({ locale }) => {
    const resolvedLocale = locale ?? 'en';

    try {
        const messages = (await import(`../messages/${resolvedLocale}.json`)).default;
        return { messages };
    } catch {
        // Fallback to English
        const messages = (await import('../messages/en.json')).default;
        return { messages };
    }
});
