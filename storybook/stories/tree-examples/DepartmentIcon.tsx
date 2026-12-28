export function DepartmentIcon({ document = false }: { document?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
      <path d={document
        ? 'M5 2h9l5 5v15H5z M14 2v6h5 M9 12h6 M9 16h6'
        : 'M2 5h8l2 3h10v12H2z M2 10h20'} />
    </svg>
  );
}
