export default function LoadingSpinner({ size = 'md', label = 'Loading', fullPage = false }) {
  const spinner = (
    <span className={`spinner spinner-${size}`} role="status" aria-label={label}>
      <span className="sr-only">{label}</span>
    </span>
  );

  if (fullPage) {
    return <div className="page-loading">{spinner}</div>;
  }

  return spinner;
}
