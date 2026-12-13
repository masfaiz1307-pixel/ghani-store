# Sprint 3 — Security, QA, Release, and Handover Checklist

This checklist is a working record. Mark an item complete only after the team has performed it and saved evidence. Do not report an unexecuted test as passed.

## 1. Database migration

- [ ] Create or select a separate Supabase development project.
- [ ] Back up the database before changing schema or functions.
- [ ] Apply migrations `001` through `004` in order if setting up a fresh database.
- [ ] If the database already has migrations `001`–`003`, apply only `004` after checking migration history.
- [ ] Verify the new RPC functions exist: `confirm_order_and_deduct_stock(uuid)`, `adjust_product_stock(uuid,text,integer,text)`, and `update_order_status(uuid,text)`.
- [ ] Verify `anon` cannot directly insert orders or order items.
- [ ] Verify unauthenticated users cannot call admin-only RPCs successfully.
- [ ] Verify public order tracking no longer returns customer name or free-text notes.

## 2. Automated checks

Run these commands from the project folder:

```bash
npm ci
npm run test
npm run lint
npm run build
```

Record the date, branch, commit, command, result, and any error for each run.

## 3. Manual testing scenarios

| ID | Scenario | Expected result | Evidence |
|---|---|---|---|
| TC-01 | Open storefront | Product catalog loads | Screenshot |
| TC-02 | Add product to cart | Cart quantity and subtotal update | Screenshot |
| TC-03 | Submit pickup order | Order code is generated and shown | Screenshot; redact customer data |
| TC-04 | Submit delivery order | Delivery address is required and fee is included | Screenshot; redact address |
| TC-05 | Track valid order code | Correct order status and item summary appear | Screenshot |
| TC-06 | Track invalid order code | Not-found message appears | Screenshot |
| TC-07 | Admin login with valid account | Admin dashboard opens | Screenshot |
| TC-08 | Admin login with invalid account | Access is denied | Screenshot |
| TC-09 | Confirm pending order with enough stock | Order becomes confirmed and stock decreases once | Before/after screenshot |
| TC-10 | Confirm order with insufficient stock | Confirmation fails and stock remains unchanged | Screenshot/database evidence |
| TC-11 | Reject pending order | Order becomes rejected | Screenshot |
| TC-12 | Move confirmed → preparing → ready → completed | Each allowed transition succeeds | Screenshot |
| TC-13 | Attempt an invalid status transition | Database rejects the change | API/error evidence |
| TC-14 | Stock-in adjustment | Stock increases and transaction is recorded | Before/after screenshot |
| TC-15 | Stock-out above available stock | Database rejects it; stock does not become negative | Screenshot/database evidence |
| TC-16 | Open sales report | Period totals and best sellers display | Screenshot |
| TC-17 | Save store settings | Updated settings persist after refresh | Screenshot |
| TC-18 | Open `/api/health` | Healthy database returns HTTP 200; unavailable database returns HTTP 503 | Postman response |

## 4. API validation evidence

At minimum, save Postman evidence for:

- `GET /api/health` when Supabase is connected.
- `GET /api/health` when the database is unavailable or configuration is missing (expected HTTP 503).
- Customer order creation using the `create_customer_order` RPC, with test data only.
- Public order status lookup using `get_order_status`.
- Admin-only RPC calls while signed in as an admin.
- Admin-only RPC calls while unauthenticated, which must fail.

Do not include real customer names, phone numbers, addresses, access tokens, or API keys in screenshots or submitted evidence.

## 5. Release checklist

- [ ] All automated checks pass locally and in GitHub Actions.
- [ ] Manual test cases have results and evidence.
- [ ] Database migration has been tested in development.
- [ ] Environment variables are configured in Vercel; no secrets are committed.
- [ ] Pull request reviewed and merged into the integration branch.
- [ ] Release candidate deployed and smoke-tested.
- [ ] Production release approved by the business owner.
- [ ] Release notes updated with actual version, date, changes, and known limitations.
- [ ] Rollback procedure tested or documented.

## 6. Monitoring and handover

- [ ] Check `/api/health` after deployment.
- [ ] Record incidents with date, impact, symptoms, and resolution.
- [ ] Record root-cause analysis and corrective/preventive action for real incidents.
- [ ] Give the business owner the user manual.
- [ ] Confirm who owns Supabase, GitHub, and Vercel access.
- [ ] Explain backup, support, and rollback responsibilities.

## 7. Evidence still requiring project-owner input

- Live deployment URL and production environment confirmation.
- Actual GitHub Actions run links.
- Actual Postman collection and response screenshots.
- Actual UAT approval from the business owner.
- Real incident/monitoring records, if any occurred.
- Final KPI measurements and retrospective notes.
