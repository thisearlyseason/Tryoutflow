/** Related counts share one reading order on phones, tablets and desktop. */
export function SummaryCounts({
  title,
  items,
}: {
  title: string;
  items: readonly { label: string; value: number }[];
}) {
  return (
    <section className="summary-counts" aria-label={title}>
      <h2>{title}</h2>
      <dl>
        {items.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
