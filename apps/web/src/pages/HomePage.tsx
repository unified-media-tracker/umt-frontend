import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { MediaCategory, MediaResponse } from '@umt/shared/dto/media';
import { Footer } from '../components/layout/Footer';
import { MediaCard } from '../components/media/MediaCard';
import { PosterArt } from '../components/media/PosterArt';
import { FilterChips } from '../components/ui/FilterChips';
import { EmptyMessage, LoadingMessage } from '../components/ui/PageMessage';
import { mediaApi } from '../lib/api';
import { CATEGORY_LABEL, daysUntil, isUpcoming, riskClass, startOfCurrentMonth } from '../lib/mediaFormat';
import { posterGradient } from '../lib/posterPlaceholder';
import styles from './HomePage.module.css';

type CategoryFilter = 'ALL' | MediaCategory;

const CATEGORIES = Object.keys(CATEGORY_LABEL) as MediaCategory[];
const SHELF_SIZE = 12;
const WALL_ROWS = 3;
const WALL_ROW_SIZE = 10;

// Popularity comes from a different source per category and isn't on one scale, so the wall takes
// each category's own favourites in turn instead of ranking them against each other.
function pickWall(items: MediaResponse[]) {
    const byCategory = CATEGORIES.map((c) => items.filter((m) => m.mediaCategory === c).sort((a, b) => b.popularityScore - a.popularityScore));
    const longest = Math.max(0, ...byCategory.map((list) => list.length));
    const mixed = Array.from({ length: longest }, (_, i) => byCategory.flatMap((list) => list.slice(i, i + 1))).flat();
    // real covers first; initials only fill in when there aren't enough
    const picked = [...mixed.filter((m) => m.coverImageUrl), ...mixed.filter((m) => !m.coverImageUrl)].slice(0, WALL_ROWS * WALL_ROW_SIZE);
    if (picked.length === 0) return [];
    // a short catalogue repeats, so a row never ends halfway across the screen
    return Array.from({ length: WALL_ROWS }, (_, row) =>
        Array.from({ length: WALL_ROW_SIZE }, (_, i) => picked[(i * WALL_ROWS + row) % picked.length]),
    );
}

export function HomePage() {
    const [items, setItems] = useState<MediaResponse[] | null>(null);
    const [failed, setFailed] = useState<MediaCategory[]>([]);
    const [category, setCategory] = useState<CategoryFilter>('ALL');

    useEffect(() => {
        let cancelled = false;
        const releaseDateFrom = startOfCurrentMonth();
        // The listing endpoint serves one category at a time; one failing shouldn't blank the page.
        Promise.allSettled(CATEGORIES.map((mediaCategory) => mediaApi.list({ mediaCategory, releaseDateFrom }))).then((results) => {
            if (cancelled) return;
            setItems(results.flatMap((r) => (r.status === 'fulfilled' ? r.value.data : [])).filter(isUpcoming));
            setFailed(CATEGORIES.filter((_, i) => results[i].status === 'rejected'));
        });
        return () => {
            cancelled = true;
        };
    }, []);

    const wall = useMemo(() => pickWall(items ?? []), [items]);

    const shelves = useMemo(() => {
        const shown = (items ?? []).filter((m) => category === 'ALL' || m.mediaCategory === category);
        const dated = shown.filter((m) => m.releaseDate && daysUntil(m.releaseDate) >= 0).sort((a, b) => a.releaseDate!.localeCompare(b.releaseDate!));
        const scored = shown.filter((m) => m.latestDelayProbability != null);
        return [
            {
                title: 'Most likely to slip',
                note: 'Delay signal of 35% and up, highest first',
                items: scored.filter((m) => riskClass(m.latestDelayProbability) !== 'low').sort((a, b) => b.latestDelayProbability! - a.latestDelayProbability!),
            },
            {
                title: 'On track',
                note: 'Soonest releases with a delay signal under 35%',
                items: dated.filter((m) => riskClass(m.latestDelayProbability) === 'low'),
            },
            { title: 'Coming soon', note: 'By release date', items: dated },
        ]
            .map((shelf) => ({ ...shelf, items: shelf.items.slice(0, SHELF_SIZE) }))
            .filter((shelf) => shelf.items.length > 0);
    }, [items, category]);

    const allFailed = failed.length === CATEGORIES.length;
    const filters = [
        { key: 'ALL' as CategoryFilter, label: 'All', count: items?.length ?? 0 },
        ...CATEGORIES.map((c) => ({ key: c as CategoryFilter, label: CATEGORY_LABEL[c].many, count: items?.filter((m) => m.mediaCategory === c).length ?? 0 })),
    ];

    return (
        <main>
            <section className={styles.hero}>
                <div className={styles.wall} aria-hidden="true">
                    {wall.map((row, i) => (
                        <div key={i} className={styles.wallRow}>
                            {row.map((m, j) => (
                                <div key={j} className={styles.tile} style={{ background: posterGradient(m.id) }}>
                                    <PosterArt item={m} />
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
                <div className={`wrap ${styles.copy}`}>
                    <h1>
                        Know about the delay
                        <br />
                        <span>before</span> it's announced
                    </h1>
                    <p>Movies, TV, games, books and music on one board. UMT's AI reads the news and shows how likely a release is to miss its date.</p>
                    <Link to="/movies" className={styles.cta}>
                        Browse movies
                    </Link>
                </div>
            </section>

            <div className="wrap">
                {!items && <LoadingMessage>Loading upcoming releases…</LoadingMessage>}

                {items && allFailed && <EmptyMessage title="Something went wrong">Could not load upcoming releases.</EmptyMessage>}

                {items && !allFailed && (
                    <>
                        <div className={styles.filters}>
                            <FilterChips label="Filter by media type" options={filters} value={category} onChange={setCategory} />
                            {failed.length > 0 && (
                                <p className={styles.partial} role="status">
                                    Could not load: {failed.map((c) => CATEGORY_LABEL[c].many).join(', ')}.
                                </p>
                            )}
                        </div>

                        {shelves.map((shelf) => (
                            <section key={shelf.title} className={styles.shelf}>
                                <div className={styles.shelfHead}>
                                    <h2>{shelf.title}</h2>
                                    <span>{shelf.note}</span>
                                </div>
                                {/* keyed by filter so a new selection starts from the first card; focusable so arrow keys scroll it */}
                                <div key={category} className={styles.track} role="group" aria-label={shelf.title} tabIndex={0}>
                                    {shelf.items.map((m) => (
                                        <MediaCard key={m.id} item={m} showCategory={category === 'ALL'} />
                                    ))}
                                </div>
                            </section>
                        ))}

                        {shelves.length === 0 && <EmptyMessage title="Nothing here yet">No upcoming releases of this type right now.</EmptyMessage>}
                    </>
                )}

                <Footer>
                    Data from TMDB, IGDB, Hardcover, Metacritic and MusicBrainz. This product uses the TMDB API but is not endorsed or certified by TMDB.
                </Footer>
            </div>
        </main>
    );
}
