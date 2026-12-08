import styles from './Button.module.css';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost';
  icon?: React.ReactNode;
}

export const Button = ({ variant = 'primary', icon, children, className = '', ...props }: ButtonProps) => {
  return (
    <button className={`${styles.button} ${styles[`button--${variant}`]} ${className}`} {...props}>
      <span>{children}</span>
      {icon && <span>{icon}</span>}
    </button>
  );
};