import type { Draft, MakerReply, ReviewStatus } from '../domain/schema';
import { draftIssues } from './rules';

/** How long the pretend maker takes to answer. */
export const REPLY_MS = 5000;

export const reviewKey = (d: Pick<Draft, 'design' | 'size'>) => JSON.stringify([d.design, d.design.templateId === 'phonecase' ? d.size : '']);

export function reviewStatus(d: Draft): ReviewStatus {
  if (d.review && d.review.of === reviewKey(d)) return d.review.status;
  return draftIssues(d).some((i) => i.level === 'review') ? 'needed' : 'not-needed';
}

export type Hold = 'blocked' | 'needed' | 'requested' | 'changes-suggested';
/** Why a draft can't be paid for yet, or null when it can. */
export function holdOn(d: Draft): Hold | null {
  if (draftIssues(d).some((i) => i.level === 'block')) return 'blocked';
  const s = reviewStatus(d);
  return s === 'not-needed' || s === 'approved' ? null : s;
}

export const HOLD_TEXT: Record<Hold, string> = {
  blocked: 'Can’t be made as designed. Open it to see why.',
  needed: 'A maker needs to review this before checkout.',
  requested: 'Waiting for the demo maker’s reply.',
  'changes-suggested': 'The demo maker suggested a change.',
};
export const STATUS_TEXT: Record<ReviewStatus, string> = {
  'not-needed': 'No review needed', needed: 'Review needed', requested: 'With the demo maker', approved: 'Approved by the demo maker', 'changes-suggested': 'Change suggested',
};

/** Stands in for a person. It applies the same rules the shopper sees and says so. */
export function makerReply(d: Draft): MakerReply {
  const issues = draftIssues(d);
  const open = issues.find((i) => i.level !== 'note' && i.fix);
  if (open) return { text: `${open.text} I’d ${open.fix!.label.charAt(0).toLowerCase()}${open.fix!.label.slice(1)}, then I’m happy to make it.`, suggestion: open.fix!.design };
  const review = issues.find((i) => i.level === 'review');
  return { text: review ? 'I’ve looked at the part that needed checking and I can make this as drawn.' : 'I can make this as drawn.' };
}

export function settle(d: Draft): Draft {
  if (d.review?.status !== 'requested') return d;
  const reply = makerReply(d);
  return { ...d, review: { ...d.review, status: reply.suggestion ? 'changes-suggested' : 'approved', reply } };
}

/** Taking the maker's own suggestion counts as approval, unless something else is still open. */
export function acceptSuggestion(d: Draft): Draft {
  const s = d.review?.reply?.suggestion;
  if (!s || !d.review) return d;
  const next: Draft = { ...d, design: s, updatedAt: Date.now() };
  const open = draftIssues(next).some((i) => i.level !== 'note' && i.fix);
  return { ...next, review: open ? undefined : { ...d.review, status: 'approved', of: reviewKey(next), reply: { text: 'With that change, I can make it.' } } };
}
