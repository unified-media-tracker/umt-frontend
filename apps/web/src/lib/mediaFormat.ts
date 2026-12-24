import type { MediaCategory, MediaResponse, ReleaseStatus, RoleType, TrendDirection } from '@umt/shared/dto/media';

export type RiskLevel = 'low' | 'mid' | 'high' | '';

export const STATUS_LABEL: Record<ReleaseStatus, string> = {
    TBA: 'TBA',
    ANNOUNCED: 'Announced',
    RUMORED: 'Rumored',
    CONFIRMED: 'Confirmed',
    DELAYED: 'Delayed',
    RELEASED: 'Released',
    CANCELED: 'Canceled',
};

export const CATEGORY_LABEL: Record<MediaCategory, { one: string; many: string }> = {
    MOVIE: { one: 'Movie', many: 'Movies' },
    TV_SHOW: { one: 'TV', many: 'TV' },
    GAME: { one: 'Game', many: 'Games' },
    BOOK: { one: 'Book', many: 'Books' },
    MUSIC: { one: 'Album', many: 'Music' },
};

// whose name goes under the title
const LEAD_ROLE: Record<MediaCategory, RoleType> = {
    MOVIE: 'DIRECTOR',
    TV_SHOW: 'DIRECTOR',
    GAME: 'DEVELOPER',
    BOOK: 'AUTHOR',
    MUSIC: 'ARTIST',
};

const TREND_ARROW: Record<TrendDirection, string> = { RISING: '↑', FALLING: '↓', STABLE: '→' };
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOWS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const FAR_FUTURE = '9999-12-31';

// The list window opens on the first of the current month: films that already landed this month
// stay visible as Released next to everything still to come, and the back catalogue stays out.
export function startOfCurrentMonth() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
}

// "Not out yet" - what the spotlight, the Upcoming count and the delay signal are about.
export const isUpcoming = (m: MediaResponse) => m.releaseDateStatus !== 'RELEASED' && m.releaseDateStatus !== 'CANCELED';

export function riskClass(p: number | null | undefined): RiskLevel {
    if (p == null) return '';
    if (p < 35) return 'low';
    if (p < 65) return 'mid';
    return 'high';
}

export function signalText(p: number | null | undefined, trend: TrendDirection | null | undefined) {
    if (p == null) return 'No signal yet';
    return `${p}% ${trend ? TREND_ARROW[trend] : ''}`.trim();
}

export function dateParts(iso: string | null | undefined) {
    if (!iso) return { day: 'TBA', mon: '' };
    const d = new Date(`${iso}T00:00:00Z`);
    return { day: String(d.getUTCDate()).padStart(2, '0'), mon: MONTHS[d.getUTCMonth()].slice(0, 3).toUpperCase() };
}

export function fullDateLabel(iso: string) {
    const d = new Date(`${iso}T00:00:00Z`);
    return `${DOWS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)} ${d.getUTCFullYear()}`;
}

export function shortDateLabel(iso: string) {
    const d = new Date(`${iso}T00:00:00Z`);
    return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)}`;
}

export function formatRuntime(minutes: number | null | undefined) {
    if (!minutes) return null;
    return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
}

export function creditLine(item: MediaResponse) {
    const lead = item.contributors.find((c) => c.role === LEAD_ROLE[item.mediaCategory])?.name;
    if (item.mediaCategory !== 'MOVIE') return [lead, item.ageRating].filter(Boolean).join(' · ');
    return [lead ? `Dir. ${lead}` : 'Director TBA', formatRuntime(item.runtimeMinutes), item.ageRating].filter(Boolean).join(' · ');
}

// Only movies have a detail page so far.
export function detailPath(item: MediaResponse) {
    return item.mediaCategory === 'MOVIE' ? `/movies/${item.id}` : null;
}

// Whole calendar days from the viewer's today, so tomorrow is 1 at any hour of the day.
export function daysUntil(iso: string) {
    const now = new Date();
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((new Date(`${iso}T00:00:00Z`).getTime() - today) / 86_400_000);
}
