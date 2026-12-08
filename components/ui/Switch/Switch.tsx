import styles from './Switch.module.css';

interface SwitchProps {
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export const Switch = ({ id, label, description, checked, onChange }: SwitchProps) => {
  return (
    <div className={styles['switch-wrapper']}>
      <div className={styles['switch-label-group']}>
        <label htmlFor={id} className={styles['switch-label']}>{label}</label>
        {description && <span className={styles['switch-description']}>{description}</span>}
      </div>
      <label className={styles.switch}>
        <input 
          type="checkbox" 
          id={id} 
          checked={checked} 
          onChange={(e) => onChange(e.target.checked)} 
        />
        <span className={styles.slider}></span>
      </label>
    </div>
  );
};