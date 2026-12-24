import type { ReactNode } from 'react';
import styles from './Footer.module.css';

export function Footer({ children }: { children: ReactNode }) {
    return (
        <footer className={styles.foot}>
            <span className={styles.fbrand}>UMT · Unified Media Tracker</span>
            <span>{children}</span>
        </footer>
    );
}
