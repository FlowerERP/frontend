import styles from './Input.module.css';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

export const Input = ({ label, id, className = '', ...props }: InputProps) => {
  return (
    <div className={`${styles['input-group']} ${className}`}>
      <label htmlFor={id} className={styles['input-label']}>{label}</label>
      <input id={id} className={styles['input-field']} {...props} />
    </div>
  );
};