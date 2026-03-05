import './Button.css';

export default function Button({
  children,
  variant = 'primary',
  size = '',
  disabled = false,
  onClick,
  type = 'button',
  className = '',
}) {
  const classes = [
    'btn',
    `btn-${variant}`,
    size && `btn-${size}`,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
