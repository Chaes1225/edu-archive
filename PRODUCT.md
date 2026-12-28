# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

<!-- Inferred from the repository unless marked "confirmed". -->

- **Students of the BISCAST College of Education.** They finish their undergraduate research, submit it to the archive, and search older studies for their own papers.
- **Advisers and faculty.** They review submitted studies and approve or reject them.
- **Admins.** They see the whole archive, manage the review queue, and change account roles.
- **Visitors.** Anyone can search and browse published studies, open a study record, and copy a citation without an account. A study PDF needs a signed-in account.
- **Confirmed:** the main users are non-technical COED students and advisers. The user asked for plain, everyday English in all copy.

## Product Purpose

EDU Archive is the online research archive for the College of Education at BISCAST. It collects completed undergraduate research in one place. Students upload their study and PDF. Faculty or an admin checks it and can edit the abstract that shows on the page. This edit does not change the original abstract in the PDF file or manuscript. Faculty or an admin then publishes or rejects it. Published studies become searchable and can be cited.

Success means a study gets submitted, reviewed, published, and found by the next student who needs it.

## Positioning

A local archive for one college, not a general paper library. Every record is tied to a COED degree program, a school year, and one of the college's 10 research areas: VMGO, Faculty, Curriculum, Student Support, Research, Extension, Library, Facilities, Laboratories, Administration. Each published record gives a ready-made APA 7, MLA 9, or Chicago citation and the full PDF.

## Operating Context

- **Submit:** create an account, sign in, open `/upload`, add the study details (title, abstract, authors, adviser, keywords, school year, program, research area) and the PDF file. The study starts as `pending`. While it is pending, the student can edit it at `/upload/[id]/edit` (details and PDF) or delete it.
- **Review:** faculty and admin accounts open `/admin/reviews` and approve or reject each study. Rejecting needs a short reason, stored in `studies.rejection_reason`; the student sees it on `/upload`. They can also edit the abstract shown on the page. This edits only the archive record, not the PDF or manuscript. Tabs: pending, published, rejected, all. A reviewer can preview the PDF.
- **Use the archive:** `/browse` searches and filters published studies by program, school year, author, and research area. A study record at `/studies/[id]` shows the abstract, metadata, related studies, and a citation box. Signed-in users can bookmark studies and open the PDF through a short-lived (5 minute) signed link.
- **Admin:** `/admin` gives an overview. `/admin/users` lists all accounts and lets an admin change a role. An admin cannot change their own role.
- **Roles:** `student` (default), `faculty`, `admin`. Stored in `public.profiles.role`.
- **Data in Supabase:** tables `studies`, `profiles`, `programs`, `areas`, `bookmarks`, `notifications`, `recent_searches`, `announcements`. Auth, Postgres, and storage come from Supabase.

## Capabilities and Constraints

- Stack: Next.js App Router with React 19, Supabase (`@supabase/ssr`), Tailwind CSS, shadcn/ui-style components. `cacheComponents: true` is on in `next.config.ts` and must stay. Pages that read Supabase data use `await connection()` inside a Suspense boundary.
- Routes: `/`, `/browse`, `/research-areas`, `/studies/[id]`, `/upload`, `/bookmarks`, `/about`, `/auth/*` (login, sign-up, forgot password, update password, error), `/admin`, `/admin/reviews`, `/admin/users`, `/protected`.
- Only `published` studies show in public search and browse.
- Known open gaps, not yet built:
  - Rejection reasons and student edit/delete of pending studies need the SQL in `supabase/migrations/20261228120000_submission_review_controls.sql` (adds `studies.rejection_reason` and the owner update/delete policies). Run it in Supabase before deploying this code.
  - Admin role changes on other accounts need a Supabase RLS policy that allows it. A failed save shows "Could not change this role. Please try again."
  - `lib/supabase/proxy.ts` still redirects guests away from the old `/login` path.
  - The About page copy is out of date in places.
  - A test search ("bea") is left in `recent_searches`.
  - Leftover Supabase starter files are still in the repo.
  - Row level security, storage rules, email setup, and deployment have not been checked.
- Undecided: the exact privacy and accessibility wording on the About page.

## Brand Commitments

- **Name:** EDU Archive — BISCAST College of Education.
- **Voice:** plain, everyday English. Short sentences. Active voice. Words a non-technical student or adviser knows. (Confirmed by the user.)
- **Identity:** the V4 look is fixed unless the user asks to change it. Teal, cream, and coral colors; DM Sans for text and Instrument Serif for accents; rounded cards; light theme only. The layout must not look generic or "made with AI".
- **Design references:** the user wants UI checked against the best real admin dashboards and websites online, and does not want a basic or simple look. The admin area should not be exaggerated.

## Evidence on Hand

- Real live data in Supabase: programs, research areas, studies, profiles.
- No verified testimonials, press, or benchmark numbers exist. Do not invent them.
- `README.md` is still the Supabase starter readme. It is not product copy.

## Product Principles

1. **Plain words first.** Every label, hint, and error message must be clear to a non-technical student or adviser.
2. **The study record is the center.** Find it, read it, cite it, open the PDF.
3. **Review before public.** Only approved studies appear to the public.
4. **Real archive, real data.** Real files, real metadata, real citations. Never fake content.
5. **Keep the V4 identity.** Polish what exists. Do not replace the brand look without the user's ask.

## Accessibility & Inclusion

No formal standard was confirmed. The About page has an accessibility section. Treat readable text size, strong color contrast, visible focus states, and keyboard-friendly controls as required on every page. <!-- inferred -->
