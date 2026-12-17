# SkillLink Phase 12A — Manual integration and security checks

Use disposable local test accounts and Razorpay TEST mode only. Do not publish tokens, cookies, .env or passwords. Keep the backend, frontend, MongoDB and Ollama running. The automated runner checks syntax and anonymous HTTP access, not full security.

| Check | Expected result |
| --- | --- |
| Customer and professional login | Correct dashboard; cannot open the other role's protected pages. |
| Admin login in private window | Admin portal opens; ordinary customer/professional sessions cannot access it. |
| Suspension of a logged-in test professional | Existing protected requests rejected, socket disconnects, new login blocked; discovery/AI excludes account after refresh. |
| Reactivation | New login works; old pre-suspension token stays invalid. |
| Verification | Directory and detail agree after refresh; audit records include action, administrator ID, reason and timestamp. |
| Service request and booking | Create a test request, apply, accept, complete; correct records appear for both accounts. |
| Ownership isolation | A different test customer cannot read another customer's conversations, requests, AI history or payment records. A different professional cannot change another professional's bookings. |
| Messaging | Two accounts can exchange messages; third account cannot access their conversation. |
| Payment | Test-mode order, capture and verification; amount matches accepted quotation, invalid signature rejected, repeated verification doesn't duplicate paid records. |
| Review | Only booking owner can review a completed booking; duplicate review rejected. |
| AI | Chat, recommendations and job matching work; private chat history remains isolated. |
| Support | Test ticket can be created, shown to admin and updated; status syncs. |
| Admin logout/password change | Existing admin session invalid; new login works. |

## Source review notes (reconstructed from supplied source and subsequent patches)

- Ordinary logout currently clears the cookie only; a copied unexpired user JWT is not revoked by logout. Suspension/reactivation uses sessionVersion and is a separate mechanism. Resolve logout replay before public deployment, including socket disconnect behavior and the intended multi-device logout policy.
- Payment backend is deliberately Razorpay test-only. Live payments need separate review, webhooks/reconciliation and operational controls. Do not replace test keys with live keys as a shortcut.
- Audit entries are embedded in user documents; not independent immutable audit storage.
- Application acceptance and booking creation use separate MongoDB writes, so interruption between steps needs recovery/consistency testing.
- Frontend pagination operates on loaded results, not full server-side pagination. Large datasets need additional work.
- Several prior test results were user-reported; no live instance or database was accessible during the source review. Do not treat this checklist as a certification.

## Next

Run `node tools/phase12a-check.mjs` from the project root with the local backend running, then `cd frontend` and `npm run build`. Send only the summary and any failing test names; redact personal data and secrets.
