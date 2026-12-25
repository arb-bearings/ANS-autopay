# Reminder and manager routing audit — 15 December 2026

Read-only audit of both live databases: ARB (633 master rows, 2,522 due rows, 17 manager profiles) and LUB (241 master rows, 2 due rows, 16 manager profiles). No database changes or messages sent. Current imported raw workbook fields were compared with stored assignments, the application's actual normalization function, current report selection rules, reminder logs, and delivery-result records. The historical window starts at midnight IST on 11 December 2026. Current mappings cannot establish what every historical message contained.

## Confirmed Nilakar/Bhasin problem

The ARB master uses manager code ST004 for two different people:

- First three rows: Pankaj Sales (D26948), Aggarwal Beairng Agencies (D26962), M/S. Gir Raj Enterprises (D26978): BHASIN SIR, gsbhasin@arb-bearings.com.
- Another 19 rows, representing 17 distinct dealers: NILAKAR RAJAN GHOSH, nilakar@arb-bearings.com; area manager N K JHA, nk@arb-bearings.com.

`syncManagersFromMasterContacts` groups by manager code and retains the first name/email. Therefore ST004 becomes Bhasin. `applySalespersonMappings` and storage normalization then overwrite the contact and invoice manager fields from this profile. Nilakar has no named ARB manager profile or summary destination. His 17 dealers are assigned to Bhasin; 11 currently have positive outstanding balances across 43 invoices.

There are also two profiles named BHASIN SIR (ST014 and ST004). Report selection accepts dealer-code OR manager-ID OR manager-name matches. Reproducing that selection against the current normalized snapshot puts 33 dealers / 259 invoices in the ST014 report and 28 dealers / 216 invoices in the ST004 report, both addressed to Bhasin. These are routing predictions, not proof those PDFs were historically sent.

## Jagdamba

- Shree Jagdamba Trading Co (D23439): master says Bhasin ST014. Old ST004 dealer membership remains, and its effective assignment is ST004. Its 73 positive outstanding invoices appear in both Bhasin report groups. Its master area-manager fields are blank, but mixing this dealer with Nilakar's dealers causes N K JHA to receive the combined report if sent. The ST014 mixed report also resolves Harsh Bhomia.
- Jagdamba Bearings (D23197): correctly mapped to Muthukumaran ST006. Its 12 December email is recorded sent to jagdambabrgs@gmail.com, matching the master. No evidence found of swapping the two Jagdamba dealers' direct recipient addresses.
- Shree Jagdamba Trading Co's last retained direct reminder is 10 December, 15:43 IST, to its matching master address. There is no retained direct reminder for it from 11 December onward.
- LUB JAGDAMBA SUPPLIERS (A26072) maps to Sanjay Mittal ST010; no recent LUB reminder activity.

## Other findings across the full database

- ARB: 30 master rows / 28 distinct codes have identity, email or manager-ID discrepancies against raw imports. This includes Nilakar, stale assignments, conflicts in the source, and two unresolved code-suffix records; it does not mean 28 dealers received messages at wrong addresses.
- Six Bhasin ST014 dealers remain in Rahul ST007's old dealer list: D23071, D23540, D24729, D24737, D24760, D26966. Five currently have outstanding invoices, and report selection includes them for both managers.
- Ten dealer codes occur in more than one manager profile. Eight currently have positive invoices. A repeated D26960 entry within the same Jayanti profile is an additional list duplicate, not an eleventh cross-manager overlap.
- 22 ARB dealer codes have duplicate master rows. Bearing House Katni (D26958) conflicts between Arif ST001 and Gourav ST002. Ridhi Sidhi Automobiles (D26987) conflicts between Prakash ST015 and Ramchandra ST008. These require a business decision about ownership.
- Duplicate Sunseed Solutions (D26941) rows contain different email addresses. Duplicate Ashok Auto Agency (D26938) rows contain `ashokauto.ghy@gmail.com` and `ashakauto.ghy@gmail.com`. Several duplicate rows have a phone number on only one row. First-match and last-match lookup paths can therefore disagree; intended addresses require verification.
- `D26960 C` (Mayur Sales Agency) and `D261051 C` (Pathak Lubricants & Spare Parts) are not consistently represented in manager dealer-code lists. Their manager names/emails agree with the raw master, but the contact manager IDs do not resolve to a manager UUID. The code parser interprets a space suffix as a name in some paths. Define whether C is part of the identifier before normalizing it.
- Four ARB due rows have no matching contact: Mauskan Automobiles (D23625), two Tathagat Sales Agency invoices (one D25890 and one without a code), and Narayan Enterprises without a code. These cannot receive ordinary matched-contact reminders.
- LUB: no duplicate master dealer codes. Eight imported rows have blank manager email fields filled from other rows of the same manager; one additional comparison difference is the manually configured Aman test dealer without raw mapping fields. Nilakar's LUB profile and Kamla Marketing row have no manager email; currently there are no outstanding invoices assigned to him in LUB.

## Area-manager hierarchy

The imported ARB rows assign Harsh Bhomia to Arif, Gourav, Jayanti, Sanjay Mittal, Sudhakar MH and some Bhasin ST014 dealers. N K JHA is assigned to Nilakar and Vipin; one row names N K JHA directly as manager. Other groups have blank area-manager assignments. There are 358 ARB master rows without an area-manager email. LUB has no area-manager email mappings.

Blank area-manager fields are intentional exclusions, not missing recipients to guess. The current area-manager CC resolver follows dealer rows, but a report containing wrongly assigned dealers consequently gets the wrong combination of area-manager CCs. Back-office and executive resolution have additional profile/name fallbacks that should use the same validated dealer assignments.

## Historical delivery and timing

172 distinct retained dealer-reminder records from 11 December onward are marked sent; each recipient matches at least one current master row for that dealer code. This checks addresses, not inbox receipt, exact historical CCs, or the correctness of amounts and historical source data. Duplicate-row address conflicts remain unresolved even where a recorded recipient matches one variant. Six of those recorded emails concern Nilakar's dealers. The email send code obtains manager CC from the invoice's manager email, making incorrect Bhasin CC routing possible, but historical CC lists were not saved.

There are no report-generation audit entries in the captured ARB database and no durable per-manager report recipient/attachment records. Batch dispatch and cron return report outcomes without persisting a complete report-delivery ledger. A search for recent matching manager-report emails in the connected Gmail mailbox returned no results; that mailbox is not established as the application's sender mailbox. Therefore individual manager/area-manager report receipt remains unverified. An SMTP sender log or the actual sent/received messages are needed to establish historical deliveries.

The conflicting master import was saved on 10 December at 17:35 IST. Due imports followed on 11, 12 and 14 December. That sequence is consistent with the issue noticed from 11 December. It does not prove the defect began that day: old memberships and the relevant matching logic predate it.

## Recommended correction

1. Resolve the master conflicts first: keep ST004 uniquely assigned to Nilakar and confirm whether the three Bhasin rows should be ST014. Confirm owners of D26958 and D26987; verify the conflicting email/phone variants and C-suffix codes. Do not choose ownership from row order.
2. Validate each upload before applying it. Reject one manager code with different identities and one dealer code with conflicting owners or recipient details. Show row numbers and conflicts for correction.
3. Rebuild dealer-to-manager memberships from the validated current master instead of unioning with old lists. Remove stale memberships and preserve blank area-manager assignments. Keep raw source values separate from derived UUIDs.
4. Use one company-scoped canonical dealer assignment for contact lookup, manager CC, report grouping and area-manager CC. Stop name/email fallback when a valid conflicting ID/code is present. Stop read-time normalization from overwriting authoritative assignments using old manager lists. Make report membership exclusive unless shared ownership is explicitly configured.
5. Before sending, validate the queued dealer, contact and recipient together. Current dispatch only checks that some matching contact exists, not that the queued address still belongs to that validated contact.
6. Save every report's manager ID, dealer/invoice IDs, To/CC, source revision, generation status, provider message ID, accepted/rejected recipients and failure reason. Provider acceptance should remain distinct from delivery confirmation.
7. Preview the rebuilt reports and verify all affected dealers, then send corrected manager reports deliberately. Do not automatically resend all dealer reminders, which would duplicate already sent messages.

## Row-level evidence

- ARB-all-dealer-mappings.csv: all 633 master rows, expected/effective manager, area manager, current report groups and historical-delivery limitation.
- LUB-all-dealer-mappings.csv: all 241 master rows with the same fields.
- ARB-manager-report-routing.csv / LUB-manager-report-routing.csv: current per-manager routing and area-manager recipients.
- ARB-reminders-since-dec11.csv: all 172 retained recent reminder records and current-master address comparison.
- ARB-contact-match-issues.csv: four unmatched due records.
- findings.json: duplicate/conflicting source groups, all flagged mappings, report candidates and recent audit events.

Code references: lib/workbook-sync.ts:282-345 (first identity retained; old memberships unioned); lib/salesperson-mapping.ts:15-71 (last manager wins and assignments overwritten); lib/storage.ts:572-604 (read-time assignment overwrite); lib/reports.ts:932-939 (OR-based report membership), 1063-1092 (area-manager CC); app/api/salespersons/sync-from-master/route.ts:108-129 (email-based merge and stale membership union); lib/contact-matching.ts (ambiguous fallback without conflict blocking); lib/reminder-engine.ts:1677-1690 (invoice-derived manager CC), 1992-1995 (weak queued-contact check).
