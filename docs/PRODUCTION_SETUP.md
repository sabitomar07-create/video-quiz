# Video Quiz production setup

## Current architecture
The existing static frontend and Gemini API remain in place. New account, dashboard, quiz-history and manual-payment APIs are additive. Supabase Auth supports email/password and Google OAuth; Supabase Postgres stores profiles, quiz history, usage and payment requests.

## 1. Supabase
1. Create a Supabase project.
2. Run `database/migrations/001_initial_schema.sql` in the SQL editor.
3. Configure Authentication > Providers > Email.
4. Enable Google OAuth and add the Supabase callback URL to the Google OAuth client.
5. Add the production and preview callback URLs in Supabase Auth URL Configuration.
6. Configure `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` in Vercel. The service-role key must only be used by server functions.

## 2. Manual payments
Vodafone Cash and InstaPay are implemented as payment-request workflows, not automatic payment rails. Users submit the transfer reference and exact configured amount. An administrator verifies the transfer independently and approves or rejects it. Approval changes the user's plan.
Set `PRO_PRICE_EGP`, `PREMIUM_PRICE_EGP`, and comma-separated `BILLING_ADMIN_EMAILS` in Vercel. Never treat a client-side confirmation or screenshot as proof of payment. Automatic payment confirmation requires a supported payment gateway/merchant integration and signed server-side webhooks.

## 3. Deploy configuration
Preserve existing `GEMINI_API_KEY` and `BLOB_READ_WRITE_TOKEN`. Add the Supabase and billing variables to Preview first. Apply the SQL migration before testing authenticated endpoints.

## 4. API routes
- GET `/api/auth/profile` — current user and plan
- GET `/api/dashboard/stats` — plan usage and dashboard summary
- GET `/api/dashboard/history` — saved quiz history
- POST `/api/quiz/save` — save quiz for authenticated user
- POST `/api/payments/submit` — submit Vodafone Cash/InstaPay transfer reference
- GET `/api/payments/status` — user's payment and subscription history
- POST `/api/payments/admin-review` — admin approval/rejection
- GET `/api/health` — configuration readiness (does not expose secrets)

All routes except health require a Supabase access token in the Authorization: Bearer header.

## 5. Important release note
The existing quiz generation endpoints are intentionally not gated by authentication in this additive backend patch, to avoid breaking the current anonymous workflow. Before charging users, integrate usage enforcement into quiz generation and call `/api/quiz/save` after quiz completion. The dashboard only contains quizzes saved through that authenticated endpoint.
