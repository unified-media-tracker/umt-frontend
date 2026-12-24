import { riskClass } from '../../lib/mediaFormat';
import styles from './DelayMeter.module.css';

export function DelayMeter({ probability, className = '' }: { probability: number | null | undefined; className?: string }) {
    const risk = riskClass(probability);
    const level = risk ? styles[risk] : '';

    return (
        <div className={`${styles.meter} ${level} ${className}`}>
            <div className={`${styles.fill} ${level}`} style={{ width: `${probability ?? 0}%` }} />
        </div>
    );
}
