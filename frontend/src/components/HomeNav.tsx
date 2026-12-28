const UPCOMING = ["Finance", "Health"];

export function HomeNav() {
  return (
    <nav className="home-nav" aria-label="Main">
      <a href="#" aria-current="page">Home</a>
      <a href="#/social">Social</a>
      <a href="#/life">Life</a>
      <a href="#/calendar">Calendar</a>

      {UPCOMING.map((name) => (
        <span key={name} title="Coming soon">{name}</span>
      ))}
    </nav>
  );
}
