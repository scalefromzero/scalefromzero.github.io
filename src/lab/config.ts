/**
 * Settings for lab 1. GitHub Pages builds have no secret settings, so they live here.
 *
 * POSTHOG_KEY: your PostHog project API key (it is public by design). Leave it empty and plays
 * are only logged in the browser console, and the page says nothing about counting.
 * WAITLIST_URL: any address that accepts a POST of the form fields "email" and "src", such as a
 * Formspree form. Leave it empty and the email form is hidden.
 */
export const POSTHOG_KEY = '';
export const POSTHOG_HOST = 'https://us.i.posthog.com';
export const WAITLIST_URL = '';
/** "Watch the episode" link. Point it at E02 (caching) or the episode that links here. */
export const EPISODE_URL = 'https://www.youtube.com/@scalefromzerodev';
