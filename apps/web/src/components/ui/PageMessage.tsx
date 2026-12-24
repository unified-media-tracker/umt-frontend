import type { ReactNode } from 'react';
import styles from './PageMessage.module.css';

export function EmptyMessage({ title, children }: { title: string; children: ReactNode }) {
    return (
        <div className={styles.empty}>
            <b>{title}</b>
            {children}
        </div>
    );
}

export function LoadingMessage({ children }: { children: ReactNode }) {
    return <div className={styles.loading}>{children}</div>;
}
