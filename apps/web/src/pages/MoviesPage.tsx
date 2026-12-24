import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { MovieResponse, ReleaseStatus } from '@umt/shared/dto/media';
import { mediaApi } from '../lib/api';
import { FAR_FUTURE, MONTHS, STATUS_LABEL, creditLine, daysUntil, fullDateLabel, isUpcoming, signalText, startOfCurrentMonth } from '../lib/mediaFormat';
import { posterGradient } from '../lib/posterPlaceholder';
import { Footer } from '../components/layout/Footer';
import { DelayMeter } from '../components/media/DelayMeter';
import { MediaCard } from '../components/media/MediaCard';
import { DateStub, PosterArt } from '../components/media/PosterArt';
import { FilterChips } from '../components/ui/FilterChips';
import { EmptyMessage, LoadingMessage } from '../components/ui/PageMessage';
import styles from './MoviesPage.module.css';

type SortKey = 'DATE' | 'RISK' | 'POP';
type StatusFilter = 'ALL' | ReleaseStatus;

const STATUS_FILTERS: { key: StatusFilter; label: string }[] = [
    { key: 'ALL', label: 'All' },
    { key: 'CONFIRMED', label: 'Confirmed' },
    { key: 'ANNOUNCED', label: 'Announced' },
    { key: 'RUMORED', label: 'Rumored' },
    { key: 'DELAYED', label: 'Delayed' },
    { key: 'TBA', label: 'TBA' },
    { key: 'RELEASED', label: 'Released' },
];

const SORTS: { key: SortKey; label: string }[] = [
    { key: 'DATE', label: 'Soonest' },
    { key: 'RISK', label: 'Delay risk' },
    { key: 'POP', label: 'Popularity' },
];

export function MoviesPage() {
    const [movies, setMovies] = useState<MovieResponse[] | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [status, setStatus] = useState<StatusFilter>('ALL');
    const [sort, setSort] = useState<SortKey>('DATE');
    const [tracked, setTracked] = useState<ReadonlySet<string>>(new Set());

    useEffect(() => {
        let cancelled = false;
        mediaApi
            .list({ mediaCategory: 'MOVIE', releaseDateFrom: startOfCurrentMonth() })
            .then((res) => !cancelled && setMovies(res.data))
            .catch(() => !cancelled && setLoadError('Could not load upcoming movies.'));
        return () => {
            cancelled = true;
        };
    }, []);

    const toggleTracked = (id: string) => {
        setTracked((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const feature = useMemo(() => {
        if (!movies) return null;
        return [...movies].filter((m) => m.releaseDate && isUpcoming(m)).sort((a, b) => a.releaseDate!.localeCompare(b.releaseDate!))[0] ?? null;
    }, [movies]);

    const filteredAndSorted = useMemo(() => {
        if (!movies) return [];
        const byStatus = status === 'ALL' ? movies : movies.filter((m) => m.releaseDateStatus === status);
        const sorters: Record<SortKey, (a: MovieResponse, b: MovieResponse) => number> = {
            DATE: (a, b) => (a.releaseDate ?? FAR_FUTURE).localeCompare(b.releaseDate ?? FAR_FUTURE),
            // a film that's already out has no delay to rank
            RISK: (a, b) => (isUpcoming(b) ? b.latestDelayProbability ?? -1 : -2) - (isUpcoming(a) ? a.latestDelayProbability ?? -1 : -2),
            POP: (a, b) => b.popularityScore - a.popularityScore,
        };
        return [...byStatus].sort(sorters[sort]);
    }, [movies, status, sort]);

    const groups = useMemo(() => {
        const byDate = sort === 'DATE';
        const order: string[] = [];
        const map = new Map<string, MovieResponse[]>();
        for (const m of filteredAndSorted) {
            const key = byDate ? (m.releaseDate ? m.releaseDate.slice(0, 7) : 'TBA') : 'ALL';
            if (!map.has(key)) {
                map.set(key, []);
                order.push(key);
            }
            map.get(key)!.push(m);
        }
        return order.map((key) => {
            const items = map.get(key)!;
            const label = !byDate
                ? sort === 'RISK'
                    ? 'Highest delay risk first'
                    : 'Most anticipated first'
                : key === 'TBA'
                  ? 'Date to be announced'
                  : `${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`;
            return { key, label, items, countLabel: `${items.length} ${items.length === 1 ? 'film' : 'films'}` };
        });
    }, [filteredAndSorted, sort]);

    if (loadError) {
        return (
            <div className="wrap">
                <EmptyMessage title="Something went wrong">{loadError}</EmptyMessage>
            </div>
        );
    }

    if (!movies) {
        return <LoadingMessage>Loading upcoming movies…</LoadingMessage>;
    }

    const statCount = (predicate: (m: MovieResponse) => boolean) => movies.filter(predicate).length;

    return (
        <div className={styles.page}>
            <section className={`wrap ${styles.head}`}>
                <div>
                    <div className={styles.eyebrow}>Movies · synced daily from TMDB</div>
                    <h1>Out now. Up next.</h1>
                    <p>Every film still on its way, plus this month's releases, ordered by when they land. Each unreleased one carries an AI-read signal on how likely it is to slip.</p>
                </div>
                <div className={styles.stats}>
                    <div className={styles.stat}>
                        <b>{statCount(isUpcoming)}</b>
                        <span>Upcoming</span>
                    </div>
                    <div className={styles.stat}>
                        <b>{statCount((m) => m.releaseDateStatus === 'RUMORED')}</b>
                        <span>Rumored</span>
                    </div>
                    <div className={styles.stat}>
                        <b>{statCount((m) => m.releaseDateStatus === 'DELAYED')}</b>
                        <span>Delayed</span>
                    </div>
                </div>
            </section>

            {feature && <FeatureCard movie={feature} />}

            <section className="wrap">
                <div className={styles.bar}>
                    <FilterChips
                        label="Filter by release status"
                        options={STATUS_FILTERS.map((f) => ({
                            ...f,
                            count: f.key === 'ALL' ? movies.length : statCount((m) => m.releaseDateStatus === f.key),
                        }))}
                        value={status}
                        onChange={setStatus}
                    />
                    <div className={styles.sortBox}>
                        <small>Sort</small>
                        <div className={styles.seg} role="group" aria-label="Sort films">
                            {SORTS.map((s) => (
                                <button
                                    key={s.key}
                                    type="button"
                                    className={sort === s.key ? styles.on : ''}
                                    aria-pressed={sort === s.key}
                                    onClick={() => setSort(s.key)}
                                >
                                    {s.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
                <div className={styles.legend}>
                    <span><i style={{ background: 'var(--ontime)' }} />Under 35% · likely on time</span>
                    <span><i style={{ background: 'var(--rumor)' }} />35-65% · worth watching</span>
                    <span><i style={{ background: 'var(--delay)' }} />Over 65% · likely to slip</span>
                </div>

                {groups.map((g) => (
                    <div key={g.key} className={styles.grp}>
                        <div className={styles.grpHead}>
                            <h2>{g.label}</h2>
                            <span>{g.countLabel}</span>
                            <hr />
                        </div>
                        <div className={styles.grid}>
                            {g.items.map((m) => (
                                <MediaCard key={m.id} item={m} tracked={tracked.has(m.id)} onToggleTracked={() => toggleTracked(m.id)} />
                            ))}
                        </div>
                    </div>
                ))}

                {groups.length === 0 && (
                    <EmptyMessage title="Nothing matches">No films with that status right now. Try another filter.</EmptyMessage>
                )}

                <Footer>Film data from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.</Footer>
            </section>
        </div>
    );
}

function FeatureCard({ movie }: { movie: MovieResponse }) {
    const inDays = movie.releaseDate ? daysUntil(movie.releaseDate) : null;

    return (
        <section className="wrap">
            <article className={styles.feature} style={{ background: movie.coverImageUrl ? undefined : posterGradient(`feature-${movie.id}`) }}>
                <div className={styles.fPoster} style={{ background: posterGradient(movie.id) }}>
                    <PosterArt item={movie} />
                    <DateStub date={movie.releaseDate} />
                </div>
                <div className={styles.fBody}>
                    <h2 className={styles.fTitle}>
                        <Link to={`/movies/${movie.id}`}>{movie.title}</Link>
                    </h2>
                    <div className={styles.fMeta}>{creditLine(movie)}</div>
                    {movie.description && <p className={styles.fOver}>{movie.description}</p>}
                    <div className={styles.fFacts}>
                        <div className={styles.fFact}>
                            <small>Release{inDays != null ? ` · in ${inDays}d` : ''}</small>
                            <b>{movie.releaseDate ? fullDateLabel(movie.releaseDate) : 'To be announced'}</b>
                        </div>
                        <div className={styles.fFact}>
                            <small>Delay signal</small>
                            <b>{signalText(movie.latestDelayProbability, movie.latestConfidenceTrend)}</b>
                            <DelayMeter probability={movie.latestDelayProbability} className={styles.fMeter} />
                        </div>
                        <div className={styles.fFact}>
                            <small>Status</small>
                            <b>{STATUS_LABEL[movie.releaseDateStatus]}</b>
                        </div>
                    </div>
                    <div className={styles.fActions}>
                        <Link to={`/movies/${movie.id}`} className={`${styles.btn} ${styles.btnGhost}`}>
                            Full details →
                        </Link>
                    </div>
                </div>
            </article>
        </section>
    );
}
