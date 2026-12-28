interface BackBarProps {
  current: string;
}

export function BackBar({ current }: BackBarProps) {
  return (
    <nav className="back-bar" aria-label="Breadcrumb">
      <a href="#">
        <span aria-hidden="true">←</span> OneSpace
      </a>
      <span className="back-bar-divider" aria-hidden="true">/</span>
      <span aria-current="page">{current}</span>
    </nav>
  );
}
