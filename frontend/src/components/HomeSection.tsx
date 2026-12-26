import { useId } from "react";

const ICONS = {
  posts: "M6 3h8l4 4v14H6zM14 3v5h4M9 12h6M9 16h6",
  idea: "M9 18h6M10 21h4M8.5 15a6 6 0 1 1 7 0c-.6.5-.9 1.2-.9 3h-5.2c0-1.8-.3-2.5-.9-3Z",
  share: "M8.5 13.3l7 4M15.5 6.7l-7 4M6 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM18 3a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM18 16a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z",
  calendar: "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4M17 3v4M3 10h18",
  pencil: "M14 5l5 5M4 20l4.5-1 10-10a2.12 2.12 0 0 0-3-3l-10 10L4 20Z",
  tasks: "M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M12 6h8M12 12h8M12 18h8",
  bars: "M4 20V11h4v9M10 20V4h4v16M16 20v-6h4v6M3 20h18",
  trend: "M3 17l6-6 4 4 8-8M15 7h6v6",
  wallet: "M5 6h13a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11M20 11h-4a2 2 0 0 0 0 4h4",
  activity: "M3 12h4l3-8 4 16 3-8h4",
};

export interface HomeRow {
  label: string;
  icon: keyof typeof ICONS;
  value: string;
  // Rows for features that work today are highlighted.
  active?: boolean;
  href?: string;
}

interface HomeSectionProps {
  title: string;
  rows: HomeRow[];
}

export function HomeSection({ title, rows }: HomeSectionProps) {
  const headingId = useId();

  return (
    <section className="home-section" aria-labelledby={headingId}>
      <h2 id={headingId}>{title}</h2>

      {rows.map(({ label, icon, value, active, href }) => {
        const className = `home-row${active ? " active" : ""}`;
        const content = (
          <>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d={ICONS[icon]} />
            </svg>
            <span className="home-row-label">{label}</span>
            <span className="home-row-value">{value}</span>
          </>
        );

        return href ? (
          <a key={label} className={className} href={href}>
            {content}
          </a>
        ) : (
          <div key={label} className={className}>
            {content}
          </div>
        );
      })}
    </section>
  );
}
