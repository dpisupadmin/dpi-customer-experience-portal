# Stage 3G.8 — Admin Survey Project Details

Apply the SQL migration before deploying this change. It is additive: the existing
survey rows, scores, comments, survey dates, and recognition records are untouched.

## Step 1 — Supabase migration
1. Open the existing DPI Customer Experience Portal project (not a new project).
2. In SQL Editor, create a new query, copy the entire
   `supabase/migrations/20261218_stage3g8_survey_project_details.sql` file and run it.
3. Confirm the query completes successfully. Do not delete or recreate any tables.
   The query may be saved for reference. It is safe to rerun.
4. Confirm Table Editor > customer_surveys now includes nullable text column
   `project_no`. The migration also installs the restricted backend edit RPC.

## Step 2 — GitHub / Vercel
Only after Step 1 succeeds, merge the Stage 3G.8 pull request into main,
or upload the changed files to the existing repository at the same paths.
Do not delete your repository, replace SMTP settings, or add new secrets.
Wait for the automatic production deployment in Vercel. Check /api/health
for stage 3G.8 and databaseConnected: true. A healthy endpoint alone does
not verify the migration; test an edit.

## Step 3 — Test
1. Sign in to Administration Access by email OTP.
2. Open Customer Surveys, select a month/year containing a real survey.
3. Select Edit Details; check that current project, crew and equipment values
   are prefilled. Use verified project details only; Cancel must not save.
4. Save a change and refresh. Check it remains saved and that ratings/comments
   and both original dates are unchanged.
5. Verify the Audit Log entry UPDATE SURVEY PROJECT DETAILS, including old/new values.
6. View/Download PDF and Download Survey CSV; confirm the project, crew, and equipment
   are included and the dates appear as e.g. 17-Dec-2026. Submission dates/times
   are shown in Malaysia time; the survey date itself is calendar-date-only.
7. Check the yearly filter and a new customer survey submission still work.

Project No. (120 characters), Equipment ID On-Site (250), and Crew On-Site (500)
are optional. Admins can correct existing supplementary values; prior values
are kept in the audit log. Blank values may be cleared. Only active administrators
can save edits. The database operation atomically checks for concurrent edits
and records the audit entry. No email is re-sent when editing.

The existing PDF remains one A4 page; unusually long metadata may be shortened
with an ellipsis; CSV and dashboard retain the complete values. Unsupported
characters in the standard PDF font may display as a question mark.
The CSV includes both Submitted Date and Submitted Time (MYT) rather than a single
raw timestamp; the original timestamp is unchanged in Supabase.
