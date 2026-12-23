# Product

<!-- impeccable:product-schema 1 -->

> Written from the README, code and copy in this repo. No interview was held; lines marked (inferred) need the owner's confirmation.

## Platform

web

## Users
- Founders and small teams who need their first or next customers.
- People selling B2B who need the right role at the right company.
- Founders raising a round, property sellers and brokerages, and firms looking for partners.
They work alone or in small teams, at a laptop, between other jobs (inferred).

## Product Purpose
Start from your website. FreshLien finds likely buyers, drafts a personal email for each, follows up after you approve, and brings the replies to one inbox with an answer drafted. Success is a reply from someone interested.

## Positioning
One product for three jobs (confirmed by the owner, 2026-12-23): finding customers and emailing them, running commercial property deals, and raising from investors. Each job has its own pipeline stages (`lib/stages.ts`). Lead with all three, never customers alone.

FreshLien does the work up to the send. A person approves the audience, the emails and the daily limit.

## Operating Context
Inputs: a website, a brief or a deck. Outputs: matched people, drafts, replies by intent, a pipeline, a Data Room link with view tracking, a deck, a PDF report.

## Capabilities and Constraints
- 100 free emails, then $0.08 per email. Sending stops at zero credits.
- The agent can never launch, send or spend. Launch needs the user's click; replies send only from the inbox.
- Without connected services the app shows sample data, labelled, and sends nothing.
- Never present an integration listed as "Coming soon" as working.
- Customers never see the sending provider's name.

## Brand Commitments
- Name: FreshLien. Plain words, short sentences.
- Light and dark themes.

## Evidence on Hand
No customers, testimonials, backers, partners or events yet (`src/lib/proof.ts` is empty). Do not invent any. Product scenes use example data and say so.

## Product Principles
1. Nothing sends without a person's approval, and the interface makes that visible.
2. Show the reason and the source next to every claim.
3. The people who said yes come first.
4. Say what is sample data.

## Accessibility & Inclusion
WCAG 2.1 AA contrast, full keyboard use, reduced-motion support (inferred).
