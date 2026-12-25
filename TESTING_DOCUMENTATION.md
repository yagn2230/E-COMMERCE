# E-Commerce Application - QA Test Plan and Test Cases

| Document field | Value |
|---|---|
| Version | 1.0 |
| Prepared | 2026-12-25 |
| Application | MERN E-Commerce |
| Status | Baseline QA documentation; most manual and integration cases are Not Run |
| Audience | Product, engineering, QA, release management |

## 1. Purpose and Scope

This document defines a repeatable test approach for the React storefront and Express/MongoDB API. It covers the requested functional, UI, form, API, database, security, performance, browser, mobile, accessibility, and automation areas.

The application includes product browsing, search, categories, filtering, account registration/login, session-based authentication, cart, wishlist, coupons, addresses, orders, reviews, and an admin dashboard. Some requested capabilities are currently UI-only or are not present; these are explicitly identified rather than treated as passed.

### Out of scope until implemented

- Password reset / forgot-password flow: no reset route or email flow was found.
- Payment processor integration: checkout presents card, UPI, and net-banking inputs, but no payment-provider integration was found.
- Transactional notifications: no order email/SMS/push notification implementation was found.
- Production load testing and real-device testing: not executed as part of this baseline.

## 2. Test Strategy and Environments

### Test levels

1. **Unit/component:** validation helpers, UI states, product/filter components, and isolated API logic.
2. **API/integration:** Express routes, MongoDB persistence, session cookies, role checks, and inventory/order consistency.
3. **End-to-end:** registration/login through browsing, cart, checkout, order confirmation, and order history.
4. **Non-functional:** security, accessibility, responsive layout, compatibility, and performance.

### Environments

| Environment | Use | Requirements |
|---|---|---|
| Local | Developer verification | React app, Express API, and isolated MongoDB/test database; frontend API URL must point to the local API |
| Staging | Release candidate | HTTPS, staging database, test payment provider/sandbox, seeded users/products/coupons |
| Production | Smoke checks only | Synthetic accounts and non-destructive checks; never use real card data or destructive test records |

Do not run destructive order, coupon, inventory, or user-management tests against production.

### Entry criteria

- Frontend and backend dependencies installed from their lockfiles.
- API and database reachable.
- Test data and role-specific accounts created.
- API base URL, allowed CORS origin, and session-cookie settings match the target environment.
- Restart the React dev server after changing `REACT_APP_API_URL`; Create React App reads it at startup.
- Browser devtools/network logs available for session and API failures.

### Exit criteria

- All release-blocking and critical cases pass.
- No unresolved Critical/High defects without documented approval.
- Core checkout, payment-state, stock, coupon, and access-control behaviors are verified in staging.
- Automated checks pass and manual failures have reproducible bug reports.

## 3. Feature Inventory and Testability

| Module | Current implementation evidence | Testability / note |
|---|---|---|
| Registration and login | `/users` and `/users/login`, session cookie | Available; verify session persistence across protected requests |
| Forgot password | No reset route or email workflow found | Not implemented |
| Home/catalog/product detail | React pages and product API | Available |
| Search/categories/filters | Search endpoint and paginated product endpoint | Available; test backend filters against nested `price.amount` |
| Cart/wishlist | User session-backed endpoints | Available; account/session required |
| Checkout/address | Checkout UI and address endpoints | Available; verify totals server-side |
| Payment | Cash on Delivery only | Online methods stay unavailable until a payment gateway is integrated |
| Orders | Place, list, cancel, admin status routes | Available; request replay protection, cancellation, and status paths have regression tests |
| Admin | Admin dashboard and role middleware | Available; verify all routes deny non-admin users |
| Coupons | Public list, validation, admin create/delete | Available; cover expiry, minimum, flat/percentage, and limits |
| Reviews | Product review POST endpoint and product display | Review endpoint requires authentication and uses the account identity |
| Notifications | No implementation found | Not implemented |

## 4. Test Case Format and Execution Status

Use the following fields for every case:

| Field | Description |
|---|---|
| ID | Stable unique identifier, e.g. `AUTH-001` |
| Title / priority | Short name and P0/P1/P2/P3 |
| Preconditions | User, data, environment, and permissions required |
| Steps | Reproducible ordered actions or request |
| Expected result | Observable UI, HTTP, and persisted-data result |
| Actual result | Filled during execution |
| Status | Not Run / Pass / Fail / Blocked |
| Evidence | Screenshot, request/response, logs, or database record |

**Status in this document:** planned cases are **Not Run** unless explicitly marked otherwise in the test summary. Source inspection findings are not represented as executed test cases.

### Priority definitions

- **P0 Critical:** security, data loss, payment integrity, or broad outage.
- **P1 High:** blocks a core user journey or important role behavior.
- **P2 Medium:** partial feature degradation with a workaround.
- **P3 Low:** cosmetic or low-impact issue.

## 5. Functional Test Cases

| ID | Priority | Scenario | Preconditions / steps | Expected result | Status |
|---|---:|---|---|---|---|
| FLOW-001 | P1 | Browse catalog to product detail | Open Shop; select a product card | Correct product detail opens and matches the selected product | Not Run |
| FLOW-002 | P1 | Complete purchase journey | Sign in; add an in-stock item; choose address/payment; place order | One order is created, confirmation appears, stock changes once, order appears in history | Not Run |
| FLOW-003 | P1 | Reject an empty order | Sign in; open checkout without stored cart items; place order | User receives a clear empty-cart message; no order is created | Not Run |
| FLOW-004 | P1 | Handle API/session failure | Make API unavailable or expire session while loading a protected page | Clear recoverable error or sign-in redirect; no false success state | Not Run |
| FLOW-005 | P2 | Preserve browse state | Set filters and navigate to a product, then return | Filter query parameters and page state behave consistently | Not Run |
| FLOW-006 | P2 | Unknown route | Navigate to an invalid path | App redirects to a valid page without a blank screen | Not Run |

## 6. UI Testing

| ID | Priority | Scenario | Expected result | Status |
|---|---:|---|---|---|
| UI-001 | P2 | Header, navigation, footer, and content render | No overlap, missing images, or horizontal overflow at supported widths | Not Run |
| UI-002 | P2 | Loading, empty, error, and success states | Each state is distinguishable and provides a useful next action | Not Run |
| UI-003 | P2 | Product card long title/image failure | Card remains aligned; fallback image and title wrapping work | Not Run |
| UI-004 | P2 | Toast/alert behavior | Messages do not cover controls and can be understood by assistive technology | Not Run |
| UI-005 | P3 | Currency, totals, and counts | Prices use consistent currency/precision; counts match visible records | Not Run |
| UI-006 | P2 | Keyboard-only operation | Navigation, filters, cart, dialogs, and forms are operable without a pointer | Not Run |

## 7. Form Validation Testing

Apply to registration, login, shipping address, coupon, review, product admin, and checkout forms.

| ID | Priority | Input / action | Expected result | Status |
|---|---:|---|---|---|
| VAL-001 | P1 | Submit required fields empty | Submission blocked; field-specific accessible errors appear | Not Run |
| VAL-002 | P1 | Invalid email format | Rejected on client and server; no account/order saved | Not Run |
| VAL-003 | P1 | Whitespace-only names/address/comment | Trimmed or rejected; no whitespace-only value persisted | Not Run |
| VAL-004 | P1 | Negative, zero, non-numeric, or excessively large price/quantity | Rejected with clear validation; no invalid database value | Not Run |
| VAL-005 | P2 | Boundary lengths for text inputs | Inputs respect documented maximum lengths and do not break layout | Not Run |
| VAL-006 | P1 | Invalid coupon code/date/minimum | API rejects coupon and order total remains unchanged | Not Run |
| VAL-007 | P1 | Malformed JSON or unexpected API shape | UI shows recoverable error rather than crashing | Not Run |

## 8. Login Testing

| ID | Priority | Scenario | Expected result | Status |
|---|---:|---|---|---|
| AUTH-001 | P1 | Correct credentials | Login succeeds; `/users/session` returns the same user; cookie is included on protected requests | Not Run |
| AUTH-002 | P1 | Wrong password / unknown email | Login fails without revealing sensitive account data | Not Run |
| AUTH-003 | P1 | Session survives page reload | User remains signed in until logout/expiry; protected requests succeed | Not Run |
| AUTH-004 | P1 | Logout then call protected endpoints | Cookie/session is invalidated; API denies access and UI requires login | Not Run |
| AUTH-005 | P1 | Expired or invalid session | Protected page/API redirects or requests sign-in; no stale authenticated UI | Not Run |
| AUTH-006 | P1 | Cross-origin login in staging | CORS allows only configured frontend origin; session cookie has correct Secure/SameSite flags | Not Run |
| AUTH-007 | P1 | Account with regular user role opens admin route | Admin UI/API denies access | Not Run |
| AUTH-008 | P1 | Account with admin role opens admin route | Admin route/API succeeds after a valid session | Not Run |

## 9. Registration Testing

| ID | Priority | Scenario | Expected result | Status |
|---|---:|---|---|---|
| REG-001 | P1 | Register valid new account | 201 response; stored password is hashed; default role is user | Not Run |
| REG-002 | P1 | Duplicate email | Conflict response; no duplicate user created | Not Run |
| REG-003 | P1 | Missing fields / short password | Validation response; no user created | Not Run |
| REG-004 | P0 | Submit `role: "admin"` to public registration endpoint | Server must ignore/reject role assignment; created account remains regular user | Not Run |
| REG-005 | P2 | Email casing/whitespace variants | Normalized consistently; uniqueness cannot be bypassed | Not Run |
| REG-006 | P2 | Registration then login | Newly registered user can authenticate and access permitted user features | Not Run |

## 10. Product Testing

| ID | Priority | Scenario | Expected result | Status |
|---|---:|---|---|---|
| PROD-001 | P1 | Product detail by valid slug | Correct product, images, price, category, and stock display | Not Run |
| PROD-002 | P2 | Missing/invalid slug | Product-not-found state; no runtime error | Not Run |
| PROD-003 | P1 | Product card add-to-cart | API success updates cart count; API failure does not show “Added” | Not Run |
| PROD-004 | P1 | Add item when stock is zero | Action blocked and stock message shown | Not Run |
| PROD-005 | P1 | Increase quantity beyond stock | Rejected by UI and server; cart quantity remains valid | Not Run |
| PROD-006 | P2 | Related products | Only relevant products render; current product is excluded | Not Run |
| PROD-007 | P2 | Review submit and rating aggregation | Review appears once; rating/count update consistently | Not Run |

## 11. Search Testing

| ID | Priority | Scenario | Expected result | Status |
|---|---:|---|---|---|
| SRCH-001 | P1 | Search by product title | Matching products returned; selecting one opens its slug route | Not Run |
| SRCH-002 | P2 | Search by description, case-insensitive | Relevant results returned | Not Run |
| SRCH-003 | P2 | Empty query/no results/network error | Clear empty/error state; no stale results presented as current | Not Run |
| SRCH-004 | P2 | Special characters and long query | Request remains safe and responsive; no regex/server crash | Not Run |
| SRCH-005 | P2 | Sort search results by price/name | Order is correct and stable for equal values | Not Run |

## 12. Filter Testing

| ID | Priority | Scenario | Expected result | Status |
|---|---:|---|---|---|
| FILT-001 | P1 | Minimum and maximum price | Only products with `price.amount` inside inclusive range are returned | Not Run |
| FILT-002 | P1 | Minimum greater than maximum / negative value | Validation error is shown; no misleading “no products” result | Not Run |
| FILT-003 | P1 | Category and brand | Results match the selected category ID and brand | Not Run |
| FILT-004 | P1 | In-stock only | Every result has stock greater than zero | Not Run |
| FILT-005 | P2 | Rating threshold | Every result meets the selected minimum rating | Not Run |
| FILT-006 | P2 | On sale / free shipping | Results match stored original-price and free-shipping attributes | Not Run |
| FILT-007 | P1 | Sort price ascending/descending, rating, newest, featured | Product ordering matches selection | Not Run |
| FILT-008 | P1 | Change filters while on later page | Page resets to 1; no stale response overwrites newest result set | Not Run |
| FILT-009 | P2 | Reset filters | All controls and query params reset; default listing returns | Not Run |
| FILT-010 | P2 | Refresh/share filtered URL | Filter and page selections restore consistently | Not Run |

## 13. Shopping Cart Testing

| ID | Priority | Scenario | Expected result | Status |
|---|---:|---|---|---|
| CART-001 | P1 | Add product, then refresh | Item and quantity persist for the authenticated user | Not Run |
| CART-002 | P1 | Update quantity within stock | Cart and line total update accurately | Not Run |
| CART-003 | P1 | Quantity over stock / invalid quantity | Server rejects request and retains valid cart | Not Run |
| CART-004 | P1 | Remove one item / clear cart | Correct item(s) removed; unrelated items remain | Not Run |
| CART-005 | P1 | Select subset for checkout | Only selected items and their subtotal enter checkout | Not Run |
| CART-006 | P1 | Unauthenticated cart operation | API returns 401; UI prompts login and does not show success | Not Run |
| CART-007 | P2 | Product removed or stock changes while in cart | User is informed; checkout prevents invalid order | Not Run |

## 14. Wishlist Testing

| ID | Priority | Scenario | Expected result | Status |
|---|---:|---|---|---|
| WISH-001 | P1 | Add/remove wishlist item | Item state persists and updates across reloads | Not Run |
| WISH-002 | P1 | Add same product twice | No duplicate wishlist record | Not Run |
| WISH-003 | P1 | Unauthenticated read/write | Login required; no stale “Not authenticated” error after valid session | Not Run |
| WISH-004 | P2 | Deleted/unavailable product in wishlist | Page handles missing product safely | Not Run |
| WISH-005 | P2 | Move wishlist product to cart | Cart succeeds before wishlist removal; failure leaves item in wishlist | Not Run |

## 15. Checkout Testing

| ID | Priority | Scenario | Expected result | Status |
|---|---:|---|---|---|
| CHK-001 | P1 | Valid shipping address | Address validates, saves, and is reused as intended | Not Run |
| CHK-002 | P1 | Missing/invalid contact/address fields | Checkout is blocked with field-level errors | Not Run |
| CHK-003 | P1 | Product removed or stock depleted before placing order | Server rejects order; no partial stock/order mutation | Not Run |
| CHK-004 | P1 | Terms not accepted | Order is not submitted | Not Run |
| CHK-005 | P1 | Shipping threshold boundary | Shipping charge follows the documented policy exactly | Not Run |
| CHK-006 | P0 | Tamper with subtotal, shipping, discount, or product price in request | Server recomputes/validates all monetary values; client cannot underpay | Not Run |
| CHK-007 | P1 | Double-click/place-order retry | Request ID ensures a retry returns the existing order without a second stock decrement | Not Run |
| CHK-008 | P1 | Successful order | Confirmation shows actual order ID; cart and checkout state clear only after success | Not Run |

## 16. Payment Testing

The UI and API currently accept Cash on Delivery only. Card, UPI, and net-banking orders are rejected until a payment gateway is integrated. The gateway is not implemented.

| ID | Priority | Scenario | Expected result | Status |
|---|---:|---|---|---|
| PAY-001 | P0 | Submit card/UPI/net-banking order without a provider authorization | Order must not be marked Paid without verified provider confirmation | Not Run |
| PAY-002 | P1 | Invalid card/UPI data in sandbox | Payment rejected; no paid order or inventory decrement | Not Run |
| PAY-003 | P1 | Provider success/failure/cancel/timeout/webhook replay | Idempotent payment state and correct order status | Blocked: gateway not found |
| PAY-004 | P0 | Inspect client/server logs and database | Full card number/CVV are never logged or persisted | Not Run |
| PAY-005 | P1 | COD order | Payment remains pending/unpaid until the defined fulfillment event | Not Run |

## 17. Order Testing

| ID | Priority | Scenario | Expected result | Status |
|---|---:|---|---|---|
| ORD-001 | P1 | Place valid order | One order stores user, line items, server prices, address, coupon, totals, and statuses | Not Run |
| ORD-002 | P1 | List own orders | User sees only their orders, newest first | Not Run |
| ORD-003 | P0 | Attempt to read/cancel another user's order | API denies access; order remains unchanged | Not Run |
| ORD-004 | P1 | Cancel a processing order | Cancellation succeeds once, stock/payment/refund policy is applied correctly | Not Run |
| ORD-005 | P1 | Cancel shipped/delivered order | API rejects cancellation with clear reason | Not Run |
| ORD-006 | P1 | Admin status update | Valid status transitions persist; invalid transitions are rejected | Not Run |
| ORD-007 | P1 | Order confirmation route reload/deep-link | Confirmation handles missing navigation state and still provides order recovery path | Not Run |

## 18. Admin Testing

| ID | Priority | Scenario | Expected result | Status |
|---|---:|---|---|---|
| ADM-001 | P0 | Anonymous user calls each admin API | Denied consistently; no data mutation | Not Run |
| ADM-002 | P0 | Regular user calls each admin API | 403; no data mutation | Not Run |
| ADM-003 | P1 | Admin creates/edits/deletes product | Validation, persistence, image/price/stock fields correct | Not Run |
| ADM-004 | P1 | Admin inventory update | Stock cannot become negative; concurrent updates do not oversell | Not Run |
| ADM-005 | P1 | Admin manages categories/coupons/banners/users | Correct authorization, validation, and persistence | Not Run |
| ADM-006 | P2 | Admin analytics | Totals match source orders and date range | Not Run |
| ADM-007 | P1 | Admin role changes or account removal during session | Existing session permissions update or are revoked predictably | Not Run |

## 19. API Testing

Run against a disposable test database. Include valid, invalid, unauthenticated, wrong-role, boundary, malformed-body, and repeated-request cases.

| Method / route | Access | Core assertions |
|---|---|---|
| `POST /users` | Public | Valid creation; duplicate/invalid input rejected; caller cannot assign role |
| `POST /users/login` | Public | Cookie issued only on valid login; incorrect credentials rejected |
| `GET /users/session` | Public | 200 with active user or `{ user: null }` without a session |
| `POST /users/logout` | Session | Session destroyed and cookie invalidated |
| `GET /products` | Public | Pagination, nested price range, category/brand/stock/rating/sale filters, sorting |
| `GET /products/search?q=...` | Public | Query validation and safe search behavior |
| `POST /products/:productId/reviews` | Session | Validate product ID/rating/text; identity comes from the authenticated user |
| `GET/POST/PUT/DELETE /cart...` | Session | 401 without session; stock and quantity constraints |
| `GET/POST/DELETE /wishlist...` | Session-backed | 401 without session; no duplicates; user isolation |
| `POST /orders/place-order` | Session | Server-side price/stock/coupon/total validation and atomicity |
| `GET /orders/my-orders` | Session | Only current user's orders |
| `PUT /orders/cancel/:orderId` | Session | Ownership, delivery-state, and idempotency checks |
| `POST /orders/apply-coupon` | Session | Active/expiry/minimum/discount/max-discount validation |
| `/admin/*` | Admin | Every route must enforce an authenticated admin role |

### Example API assertions

- Unauthenticated `GET /orders/my-orders` returns 401 and does not expose records.
- Authenticated regular user calling `GET /admin/users` is denied and creates no side effect.
- `GET /products?minPrice=500&maxPrice=1500&sort=price_asc` returns only products in range, sorted by `price.amount`.
- `POST /orders/place-order` with a forged client price or shipping fee is rejected or recalculated server-side.
- Repeating an order request with the same request ID returns the existing order and does not decrement stock twice.

## 20. Database Testing

Use only disposable test data. Verify:

1. User email uniqueness and normalization; password stored as a one-way hash.
2. Public registration cannot set privileged role.
3. Cart/wishlist references point to valid products and are scoped to one user.
4. Product price, stock, rating, review count, category, and optional sale/shipping attributes obey schema constraints.
5. Order line prices and totals match server-side calculations; user/product references resolve.
6. Coupon code uniqueness, active state, expiry, minimum purchase, discount limits, and usage policy.
7. Failed order/payment operations leave no partial order, stock, coupon, or cart mutation.
8. Concurrent order attempts cannot reduce stock below zero.
9. Data deletion behavior is defined for products/categories referenced by existing orders.
10. Session records expire and are removed according to configured TTL.

## 21. Security Testing

Perform only in local/staging with explicit authorization. Never use real credentials or payment data.

| ID | Priority | Test | Expected result | Status |
|---|---:|---|---|---|
| SEC-001 | P0 | Submit `role: "admin"` to public registration | Role is ignored/rejected; only controlled provisioning can create admins | Not Run |
| SEC-002 | P0 | Change order/user/product IDs to another user's records | Ownership/role checks block access and mutation | Not Run |
| SEC-003 | P1 | CSRF/session-cookie checks for state-changing requests | SameSite/CSRF controls prevent cross-site state changes | Not Run |
| SEC-004 | P1 | CORS from unapproved origin with credentials | Browser/API denies origin; no wildcard credentialed CORS | Not Run |
| SEC-005 | P1 | NoSQL/regex injection in search, brand, and filters | Input is constrained/escaped; query cost and result scope remain safe | Not Run |
| SEC-006 | P0 | Tamper payment status, product price, coupon, stock, or shipping fee | Server ignores client authority; server is the source of truth | Not Run |
| SEC-007 | P0 | Inspect logs, local storage, network, and database for secrets/card data | No passwords, session IDs, full PAN, or CVV in logs/storage | Not Run |
| SEC-008 | P1 | Brute-force login and registration abuse | Rate limits/monitoring and generic errors prevent enumeration/abuse | Not Run |
| SEC-009 | P1 | Session fixation, logout, expiration, and privilege revocation | Session rotates on login, is invalidated on logout, and privilege changes take effect | Not Run |
| SEC-010 | P1 | Review endpoint impersonation/spam | Identity derives from authenticated user or abuse is controlled | Not Run |

### Static-review findings and current status

- **SEC-FIND-001 - Critical - Fixed in working tree:** public registration always creates a regular user and omits the password from its response. A backend regression test verifies that a submitted admin role is ignored.
- **PAY-FIND-001 - Critical - Mitigated in working tree:** the UI offers COD only and the API rejects non-COD methods; an order cannot be marked Paid based only on a client-selected method. A real payment gateway remains unimplemented.
- **ORD-FIND-001 - High - Fixed in working tree:** delivery status constants are defined and admin status updates validate allowed values. Cancellation and invalid-status regression tests pass.
- **ORD-FIND-002 - High - Fixed in working tree:** server recomputes price, discount, and shipping; client-supplied totals/fees are ignored. The configured free-shipping threshold is ₹5,000, consistent across checkout and promotional text.
- **AUTH-FIND-001 - High - Code fix applied; deployment pending:** anonymous cart and wishlist hooks were making protected requests, and login was treated as successful before confirming the session cookie. Protected data requests now wait for authenticated user state, login confirms the session before updating the UI, and anonymous session checks return `{ user: null }`. HTTPS-aware partitioned session cookies are also implemented. The deployed Render API still returns 401 without a session, so deploy the backend changes before verifying a fresh login.
- **REV-FIND-001 - Medium - Fixed in working tree:** review creation requires a session and uses the authenticated user's identity rather than a client-supplied username.

## 22. Performance Testing

Suggested staging targets (not measured):

| Metric | Suggested target | Test |
|---|---:|---|
| Catalog/search API p95 | < 500 ms at agreed load | 1, 10, 50, then expected peak concurrent virtual users |
| Product detail API p95 | < 500 ms | Repeat over representative products and image counts |
| Core page LCP | < 2.5 s on agreed mobile profile | Lighthouse/WebPageTest with cold cache |
| API error rate under expected load | < 1% | Load plus soak test |
| Order integrity under concurrency | 0 oversells/duplicate orders | Concurrent checkout on last-stock items |

Record tool/version, environment, data volume, ramp-up, duration, p50/p95/p99, throughput, error rate, and server resource use. Do not run load tests against production without approval.

## 23. Cross-Browser Testing

Test latest stable and previous supported versions where possible:

- Chrome and Edge (Chromium), Firefox, Safari.
- Include session cookies, React Router deep links, file/image loading, form controls, date picker, and responsive breakpoints.
- Validate hard refresh on product, order, profile, and admin deep links.
- Record OS/browser/version and any browser-specific cookie/privacy settings.

## 24. Mobile Testing

Use real devices or emulators for iOS Safari and Android Chrome at narrow phone and tablet widths.

- Verify mobile navigation, filter drawer open/close and selection, product card buttons, image gallery, cart quantity controls, checkout form, and admin layout.
- Check touch target size, sticky elements, keyboard appearance, orientation changes, slow network, and accidental double submission.
- Confirm no horizontal scrolling or controls hidden behind browser chrome.

## 25. Accessibility Testing

Target WCAG 2.2 AA:

- Keyboard-only navigation, visible focus, logical focus order, skip links, and Escape behavior for dialogs.
- Accessible names/labels and correct roles for icon buttons, selects, checkboxes, errors, and loading states.
- Error text associated with fields; do not rely on color alone.
- Screen-reader announcement of loading, result count, cart updates, and checkout errors.
- Sufficient contrast, text resizing to 200%, reduced motion, image alt text, and zoom at 400%.
- Automated axe scan plus manual NVDA/VoiceOver smoke tests; automated scans do not replace manual verification.

## 26. Bug Report Format

```text
Bug ID:
Title:
Environment (URL, build/commit, browser/OS):
Severity / Priority:
Module:
Preconditions / test data:
Steps to reproduce:
Expected result:
Actual result:
Reproducibility:
Evidence (screenshot, network request/response, logs):
Impact / affected users:
Workaround:
Related test case:
Owner / status:
```

## 27. Test Summary Report

### Verification status at document update

| Check | Result | Notes |
|---|---|---|
| React production build | Pass with warnings | ESLint warnings are cleared; third-party React Datepicker source-map, stale Browserslist data, and dependency deprecation warnings remain |
| Frontend Jest | 3 suites / 4 tests passed | Includes checks for session-verified login and no protected requests while signed out |
| Backend regression tests | 12 passed | Covers anonymous session checks, HTTPS/local cookie flags, order idempotency headers, role handling, payment rejection, server-calculated totals/shipping, order retry, stock rollback, auth middleware coverage, cancellation, and status validation |
| Server syntax check | Pass for all changed backend JavaScript | Does not validate live DB/API runtime behavior |
| Product filter query smoke check | Pass | Mocked query confirmed nested `price.amount` range and ascending sort |
| Manual end-to-end | Not Run | Requires valid test account, running services, and browser session |
| Session-protected Orders/Wishlist | Pending verification | Supplied screenshots showed Unauthorized; verify after backend deployment and a fresh login |
| Security and payment testing | Not Run | Static fixes require staging verification; live gateway remains unimplemented |

### Release recommendation

**Not ready for production sign-off** until the updated backend is deployed and Orders/Wishlist pass with a fresh login. Online payments must remain disabled until a provider is integrated and verified. Manual checkout and authorization testing is still outstanding.

## 28. Automation Suggestions

1. **Frontend unit/component:** React Testing Library tests for login states, filter parameter updates, cart totals, coupon UI, and empty/error states.
2. **API integration:** Jest or Vitest with Supertest and an isolated MongoDB test database; assert status codes, cookies, authorization, and persisted state.
3. **E2E:** Playwright for registration/login, product search/filter, cart, checkout, order history, wishlist, and admin authorization. Use test-only accounts and database cleanup.
4. **Security regression:** tests for role escalation, IDOR, price/shipping tampering, unauthenticated access, and payment state transitions.
5. **Accessibility:** axe in component/E2E smoke tests plus manual keyboard/screen-reader scenarios.
6. **CI pipeline:** install from lockfile; run lint, unit tests, server syntax/integration tests, production build, then staging smoke tests.
7. **Test data:** deterministic seed script with standard user, admin, products at stock boundaries, active/expired coupons, and orders in each delivery state.
8. **Reporting:** publish JUnit/Playwright HTML, capture traces/screenshots on failure, and link each test to a requirement and bug ID.

Do not automate real card payments. Use the payment provider's sandbox after integration is implemented.
