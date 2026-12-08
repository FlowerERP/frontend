import styles from './Card.module.css';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
}

export const Card = ({ children, hoverable = false, className = '', ...props }: CardProps) => {
  return (
    <div 
      className={`${styles.card} ${hoverable ? styles['card--hoverable'] : ''} ${className}`} 
      {...props}
    >
      {children}
    </div>
  );
};