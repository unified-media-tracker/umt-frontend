import { Link } from 'react-router-dom';
import type { MediaResponse } from '@umt/shared/dto/media';
import { CATEGORY_LABEL, STATUS_LABEL, creditLine, detailPath, shortDateLabel, signalText } from '../../lib/mediaFormat';
import { posterGradient } from '../../lib/posterPlaceholder';
import { BookmarkIcon } from '../icons';
import { DelayMeter } from './DelayMeter';
import { DateStub, PosterArt } from './PosterArt';
import styles from './MediaCard.module.css';

interface MediaCardProps {
    item: MediaResponse;
    // for lists that mix media types
    showCategory?: boolean;
    tracked?: boolean;
    // no handler, no Track button
    onToggleTracked?: () => void;
}

export function MediaCard({ item, showCategory = false, tracked = false, onToggleTracked }: MediaCardProps) {
    // a title that's already out has no delay left to signal
    const released = item.releaseDateStatus === 'RELEASED';
    const trend = item.latestConfidenceTrend;
    const path = detailPath(item);

    return (
        <article className={styles.card}>
            <div className={styles.poster} style={{ background: posterGradient(item.id) }}>
                <PosterArt item={item} />
                {onToggleTracked && (
                    <button
                        type="button"
                        className={`${styles.track} ${tracked ? styles.on : ''}`}
                        aria-label={`Track ${item.title}`}
                        aria-pressed={tracked}
                        onClick={onToggleTracked}
                    >
                        <BookmarkIcon filled={tracked} />
                    </button>
                )}
                <DateStub date={item.releaseDate} />
            </div>
            <div>
                <h3 className={styles.title}>{path ? <Link to={path}>{item.title}</Link> : item.title}</h3>
                <div className={styles.sub}>{[showCategory && CATEGORY_LABEL[item.mediaCategory].one, creditLine(item)].filter(Boolean).join(' · ')}</div>
                <div className={styles.gen}>{item.genres.map((g) => g.name).join(', ')}</div>
            </div>
            <div className={styles.row}>
                <span className={`${styles.chip} ${styles[item.releaseDateStatus.toLowerCase()] ?? ''}`}>{STATUS_LABEL[item.releaseDateStatus]}</span>
                {item.previousReleaseDate && <span className={styles.was}>was {shortDateLabel(item.previousReleaseDate)}</span>}
            </div>
            <div className={styles.sig}>
                <div className={styles.sigTop}>
                    <span>Delay signal</span>
                    <b title={released ? 'Already released' : trend ? `${trend[0]}${trend.slice(1).toLowerCase()} trend` : 'Not analysed yet'}>
                        {released ? 'Out now' : signalText(item.latestDelayProbability, trend)}
                    </b>
                </div>
                <DelayMeter probability={released ? null : item.latestDelayProbability} />
            </div>
        </article>
    );
}
