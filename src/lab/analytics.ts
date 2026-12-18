/**
 * Minimal play counting for Phase 0. Sends events to PostHog when POSTHOG_KEY in config.ts is set;
 * otherwise logs to the console. No personal data is sent: only a random id and the link's src tag.
 */
import { POSTHOG_KEY, POSTHOG_HOST } from './config';

const KEY = POSTHOG_KEY;
const HOST = POSTHOG_HOST.replace(/\/$/, '');
/** True when plays are sent to PostHog, so the page can say so. */
export const counting = KEY !== '';

/** Where the visitor came from, e.g. ?src=yt-e02 from episode 2's description. */
export const src = new URLSearchParams(location.search).get('src')?.slice(0, 40) || 'direct';

function deviceId(): string {
  try {
    let id = localStorage.getItem('sfz_device');
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem('sfz_device', id);
    }
    return id;
  } catch {
    return 'anon-' + Math.random().toString(36).slice(2);
  }
}
const distinctId = deviceId();

export function track(event: string, props: Record<string, unknown> = {}): void {
  const properties = { ...props, src, lab: 'lab-01-add-a-cache', $current_url: location.href, distinct_id: distinctId };
  if (!KEY) {
    console.info('[analytics]', event, properties);
    return;
  }
  const body = JSON.stringify({ api_key: KEY, event, properties, timestamp: new Date().toISOString() });
  try {
    if (navigator.sendBeacon) navigator.sendBeacon(`${HOST}/capture/`, new Blob([body], { type: 'application/json' }));
    else void fetch(`${HOST}/capture/`, { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true });
  } catch {
    /* analytics must never break the lab */
  }
}
