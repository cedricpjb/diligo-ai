// Does the draft answer the question that was asked? The checker (check.ts) decides whether the proof supports each
// claim. This file never changes that answer. It compares what each claim states with what was requested, works out
// whether every requested fact is covered, and only then recommends an action for the whole draft.
//
// Everything here is plain code on facts already extracted. No model is called and no amount is computed.
import { z } from 'zod';
import type { Figure } from './filing.js';
import { decimal, roundTo } from './money.js';
import { mentionsCompany, type Basis } from './stated.js';
import type { Decision, Finding, SourceText } from './types.js';

const text = z.string().trim().min(1).max(128);
export const reviewRequestSchema = z.strictObject({
  version: z.literal(1),
  facts: z.array(z.strictObject({
    id: z.string().regex(/^[A-Za-z0-9_-]{1,32}$/),
    issuer: text,
    metric: z.literal('revenue'),
    period: z.string().regex(/^20\d{2}-Q[1-4]$/),
    basis: z.enum(['reported', 'managed']).optional(),
    scope: z.literal('firmwide'),
  })).min(1).max(10),
}).refine(request => new Set(request.facts.map(fact => fact.id)).size === request.facts.length, { path: ['facts'], message: 'duplicate' });
export type ReviewRequest = z.infer<typeof reviewRequestSchema>;
export type RequestedFact = ReviewRequest['facts'][number];

export type Issue =
  | 'ISSUER_MISMATCH' | 'METRIC_MISMATCH' | 'PERIOD_MISMATCH' | 'BASIS_MISMATCH' | 'SCOPE_MISMATCH' // a different fact
  | 'PERIOD_UNSTATED' | 'BASIS_UNSTATED'; // could be the requested fact, but the sentence does not say
export type Reason = Issue
  | 'CLAIM_CONTRADICTED' | 'CLAIM_UNSETTLED' | 'REQUIRED_FACT_MISSING' | 'REQUIRED_FACT_UNCLEAR' | 'REQUEST_BASIS_NEEDED' | 'ISSUER_NOT_IN_PROOF'
  | 'QUOTE_DROPPED' | 'AMOUNT_NOT_CHECKED' | 'EXTRACTION_INCOMPLETE' | 'NO_CLAIMS_CHECKED';
export type Action = 'pass' | 'revise' | 'review';
export type Fit = 'matches' | 'unclear' | 'different';
export type FactStatus = 'answered' | 'contradicted' | 'unclear' | 'missing';

/** What one checked claim says about itself, and what the passage that settled it says. */
export interface ClaimFacts {
  finding: Finding;
  metric: string | null; company: string | null; period: string | null; basis: Basis | null; segment: string | null;
  evidence: { period: string | null; basis: Basis | null } | null;
}
/** How much of the draft was really checked. */
export interface ExtractionHealth {
  mode: 'claude' | 'fallback'; returned: number; dropped: number; failed_chunks: number;
  /** Claims the model returned in a form that could not be read, or beyond the limit. */
  unreadable: number;
  /** Dollar amounts in the draft that no claim covers. */
  unchecked_amounts: number;
}
export interface Review {
  version: 1; action: Action; reasons: Reason[];
  facts: { id: string; status: FactStatus; answered_by: string[]; closest_finding: string | null;
    suggestion: { amount_usd: string; period: string; basis: Basis | null; source: { name: string; quote: string } } | null }[];
  claims: { finding_id: string;
    stated: { issuer: string | null; metric: string | null; period: string | null; basis: Basis | null; segment: string | null };
    evidence: { period: string | null; basis: Basis | null } | null;
    fits: { fact_id: string; fit: Fit; issues: Issue[] }[] }[];
  extraction: ExtractionHealth;
}

const DIFFERENT = new Set<Issue>(['ISSUER_MISMATCH', 'METRIC_MISMATCH', 'PERIOD_MISMATCH', 'BASIS_MISMATCH', 'SCOPE_MISMATCH']);

export function fitOf(claim: ClaimFacts, fact: RequestedFact): { fit: Fit; issues: Issue[] } {
  const issues: Issue[] = [];
  if (claim.metric !== fact.metric) issues.push('METRIC_MISMATCH');
  if (claim.company && !mentionsCompany(fact.issuer, claim.company) && !mentionsCompany(claim.company, fact.issuer)) issues.push('ISSUER_MISMATCH');
  if (claim.segment) issues.push('SCOPE_MISMATCH');
  if (!claim.period || claim.period === 'AMBIGUOUS') issues.push('PERIOD_UNSTATED');
  else if (claim.period !== fact.period) issues.push('PERIOD_MISMATCH');
  // The basis comes from the sentence, never from the row that matched its number.
  if (fact.basis && !claim.basis) issues.push('BASIS_UNSTATED');
  else if (fact.basis && claim.basis !== fact.basis) issues.push('BASIS_MISMATCH');
  return { fit: issues.some(issue => DIFFERENT.has(issue)) ? 'different' : issues.length ? 'unclear' : 'matches', issues };
}

/** The proof's figures for a requested fact: right company, firmwide, dollars, clear unit. */
function requestedFigures(fact: RequestedFact, figures: Figure[]): Figure[] {
  return figures.filter(figure => figure.key === fact.metric && figure.period === fact.period && figure.money !== null
    && figure.firmwide && figure.currency === 'USD' && !figure.unitUnclear && mentionsCompany(`${figure.source.name}\n${figure.source.text}`, fact.issuer)
    && (!fact.basis || figure.basis === fact.basis));
}
function suggestionFor(fact: RequestedFact, figures: Figure[]): Review['facts'][number]['suggestion'] {
  const found = requestedFigures(fact, figures).sort((a, b) => a.money!.quantum < b.money!.quantum ? -1 : a.money!.quantum > b.money!.quantum ? 1 : 0);
  const best = found[0];
  // Offered only when every matching passage agrees with it.
  if (!best || found.some(figure => roundTo(best.money!.cents, figure.money!.quantum) !== figure.money!.cents)) return null;
  return { amount_usd: decimal(best.money!.cents), period: fact.period, basis: best.basis, source: { name: best.source.name, quote: best.quote } };
}

export function reviewAnswer(request: ReviewRequest, claims: ClaimFacts[], figures: Figure[], proofs: SourceText[], extraction: ExtractionHealth): Review {
  const reasons = new Set<Reason>();
  const decided = (decision: Decision) => claims.some(claim => claim.finding.decision === decision);
  const fits = new Map(claims.map(claim => [claim, request.facts.map(fact => ({ fact, ...fitOf(claim, fact) }))]));
  let ambiguousRequest = false;

  const facts = request.facts.map(fact => {
    const own = claims.map(claim => ({ claim, ...fits.get(claim)!.find(item => item.fact === fact)! }));
    const matching = own.filter(item => item.fit === 'matches');
    const unclear = own.filter(item => item.fit === 'unclear');
    const has = (decision: Decision) => matching.some(item => item.claim.finding.decision === decision);
    let status: FactStatus = has('NO') ? 'contradicted' : has('YES') ? 'answered' : matching.length || unclear.length ? 'unclear' : 'missing';
    // The question itself is ambiguous when it names no basis and the proof has figures on both.
    if (!fact.basis && new Set(requestedFigures(fact, figures).map(figure => figure.basis).filter(Boolean)).size > 1) {
      ambiguousRequest = true; reasons.add('REQUEST_BASIS_NEEDED');
      if (status === 'answered') status = 'unclear';
    }
    if (!proofs.some(proof => mentionsCompany(`${proof.name}\n${proof.text}`, fact.issuer))) {
      reasons.add('ISSUER_NOT_IN_PROOF');
      if (status === 'answered') status = 'unclear';
    }
    if (status === 'missing') reasons.add('REQUIRED_FACT_MISSING');
    if (status === 'unclear') reasons.add('REQUIRED_FACT_UNCLEAR');
    // The nearest miss: same metric, fewest differences. It explains a gap; it never fills one.
    const closest = own.filter(item => item.fit !== 'matches' && !item.issues.includes('METRIC_MISMATCH')).sort((a, b) => a.issues.length - b.issues.length)[0];
    if (status !== 'answered') closest?.issues.forEach(issue => reasons.add(issue));
    return { id: fact.id, status, answered_by: status === 'answered' ? matching.filter(item => item.claim.finding.decision === 'YES').map(item => item.claim.finding.id) : [],
      closest_finding: status === 'answered' ? null : (matching[0] ?? closest)?.claim.finding.id ?? null,
      suggestion: status === 'answered' ? null : suggestionFor(fact, figures) };
  });

  if (decided('NO')) reasons.add('CLAIM_CONTRADICTED');
  if (decided('NEEDS_REVIEW')) reasons.add('CLAIM_UNSETTLED');
  if (extraction.dropped) reasons.add('QUOTE_DROPPED');
  if (extraction.unchecked_amounts) reasons.add('AMOUNT_NOT_CHECKED');
  if (extraction.mode === 'fallback' || extraction.failed_chunks || extraction.unreadable) reasons.add('EXTRACTION_INCOMPLETE');
  if (!claims.length) reasons.add('NO_CLAIMS_CHECKED');

  const incomplete = (['QUOTE_DROPPED', 'AMOUNT_NOT_CHECKED', 'EXTRACTION_INCOMPLETE', 'NO_CLAIMS_CHECKED', 'ISSUER_NOT_IN_PROOF'] as const).some(reason => reasons.has(reason));
  // In order: a false statement must be fixed; an unfinished check needs a person; then the question must be answered.
  const action: Action = decided('NO') ? 'revise'
    : incomplete || decided('NEEDS_REVIEW') || ambiguousRequest || facts.some(fact => fact.status === 'unclear') ? 'review'
    : facts.some(fact => fact.status === 'missing') ? 'revise' : 'pass';

  return { version: 1, action, reasons: [...reasons].sort(), facts,
    claims: claims.map(claim => ({ finding_id: claim.finding.id,
      stated: { issuer: claim.company, metric: claim.metric, period: claim.period === 'AMBIGUOUS' ? null : claim.period, basis: claim.basis, segment: claim.segment },
      evidence: claim.evidence,
      fits: fits.get(claim)!.map(({ fact, fit, issues }) => ({ fact_id: fact.id, fit, issues })) })),
    extraction };
}
