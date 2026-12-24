import styles from './FilterChips.module.css';

interface FilterChipsProps<K extends string> {
    label: string;
    options: { key: K; label: string; count: number }[];
    value: K;
    onChange: (key: K) => void;
}

export function FilterChips<K extends string>({ label, options, value, onChange }: FilterChipsProps<K>) {
    return (
        <div className={styles.chips} role="group" aria-label={label}>
            {options.map((o) => (
                <button
                    key={o.key}
                    type="button"
                    className={`${styles.chipBtn} ${value === o.key ? styles.on : ''}`}
                    aria-pressed={value === o.key}
                    onClick={() => onChange(o.key)}
                >
                    {o.label}
                    <i>{o.count}</i>
                </button>
            ))}
        </div>
    );
}
