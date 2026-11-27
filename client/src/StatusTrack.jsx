import { STATUS_NAMES } from './ui.js';

const STEPS = ['open', 'in_progress', 'resolved', 'closed'];

// four stops a ticket moves through; filled up to the current one
export default function StatusTrack({ status, labels = false }) {
  const at = STEPS.indexOf(status);
  return (
    <ol className={`track ${labels ? 'labelled' : ''}`} data-status={status} aria-label={`Status: ${STATUS_NAMES[status]}`}>
      {STEPS.map((s, i) => (
        <li key={s} className={i < at ? 'done' : i === at ? 'now' : ''}>
          {labels && <span>{STATUS_NAMES[s]}</span>}
        </li>
      ))}
    </ol>
  );
}
