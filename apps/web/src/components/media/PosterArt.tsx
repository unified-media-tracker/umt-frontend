import { useState } from 'react';
import type { MediaResponse } from '@umt/shared/dto/media';
import { posterInitials } from '../../lib/posterPlaceholder';
import { dateParts } from '../../lib/mediaFormat';
import styles from './PosterArt.module.css';

// The cover, or the title's initials when there is none. Cover Art Archive answers 404 for albums
// nobody has uploaded a cover for, so a failed load counts as "none" too.
export function PosterArt({ item }: { item: MediaResponse }) {
    const [failedUrl, setFailedUrl] = useState<string | null>(null);

    if (!item.coverImageUrl || item.coverImageUrl === failedUrl) {
        return <span className={styles.glyph}>{posterInitials(item.title)}</span>;
    }
    return <img className={styles.posterImg} src={item.coverImageUrl} alt="" loading="lazy" onError={() => setFailedUrl(item.coverImageUrl!)} />;
}

export function DateStub({ date }: { date: string | null | undefined }) {
    const { day, mon } = dateParts(date);
    return (
        <div className={styles.stub}>
            <b>{day}</b>
            <span>{mon}</span>
        </div>
    );
}
