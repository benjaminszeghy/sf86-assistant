import type { Issue } from '../engine/completion';
import { jumpHref } from '../engine/walk';

/** Unfinished items, each a link that opens the section at that exact field. */
export function IssueLinks({ sectionId, issues, limit }: { sectionId: string; issues: Issue[]; limit?: number }) {
  const shown = limit ? issues.slice(0, limit) : issues;
  return (
    <ul class="issue-links">
      {shown.map((i) => (
        <li>
          {i.where && <span class="issue-where">{i.where} › </span>}
          <a href={jumpHref(sectionId, i.path)}>{i.label}</a>: {i.message}
        </li>
      ))}
      {limit && issues.length > limit && (
        <li>
          <a href={jumpHref(sectionId)}>and {issues.length - limit} more</a>
        </li>
      )}
    </ul>
  );
}
