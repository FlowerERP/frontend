import styles from './Select.module.css';

interface Option {
    value: string;
    label: string;
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
    label: string;
    options: Option[];
    placeholder?: string; // <--- Добавили
}

export const Select = ({ label, id, options, placeholder, className = '', ...props }: SelectProps) => {
    return (
        <div className={`${styles['select-group']} ${className}`}>
            <label htmlFor={id} className={styles['select-label']}>{label}</label>
            <select id={id} className={styles['select-field']} {...props}>
                {placeholder && (
                    <option value="" disabled>
                        {placeholder}
                    </option>
                )}
                {options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                        {opt.label}
                    </option>
                ))}
            </select>
        </div>
    );
};