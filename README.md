# Clinic Command OS — White-Label Interactive Sandbox

A lightweight **Conversion & Command Layer** built to sit *in front of* a clinic's existing calendar, POS, or EMR — designed for boutique MedSpa, aesthetic, dental, and specialty clinic operators and white-label marketing agency partners.

**Live Sandbox:** [https://raelpinpin-create.github.io/clinic-command-os-demo/](https://raelpinpin-create.github.io/clinic-command-os-demo/)

> **Note:** This public sandbox runs entirely client-side with synthetic placeholder data (`localStorage` + `BroadcastChannel` multi-tab sync). Zero real patient records, credentials, or backend secrets exist in this repository.

---

## White-Label URL Recipes (`?whiteLabel=1`)

Drop these query parameters onto the live URL to preview any clinic or agency brand instantly with isolated sandbox storage and zero demo banners:

| Use Case | Link Pattern |
| :--- | :--- |
| **Default Overview** | [`/?whiteLabel=1`](https://raelpinpin-create.github.io/clinic-command-os-demo/?whiteLabel=1) |
| **Custom Clinic & Accent** | [`/?whiteLabel=1&clinic=Vela+MedSpa&branch=Miami+Brickell&staff=Dr.+Sofia+Lin&accent=1E3A5F`](https://raelpinpin-create.github.io/clinic-command-os-demo/?whiteLabel=1&clinic=Vela+MedSpa&branch=Miami+Brickell&staff=Dr.+Sofia+Lin&accent=1E3A5F) |
| **Patient Booking Portal & QR** | [`/?whiteLabel=1&view=portal`](https://raelpinpin-create.github.io/clinic-command-os-demo/?whiteLabel=1&view=portal) |
| **Ops, RBAC & Audit Log (Agency Tech Proof)** | [`/?dev=1&view=ops`](https://raelpinpin-create.github.io/clinic-command-os-demo/?dev=1&view=ops) |

### Supported Query Parameters
- `whiteLabel=1` (or `true`) — swaps the browser tab label to `Operations Hub` (or your custom `brand` value)
- `dev=1` (or `true`) — shows the technical **Ops & Governance** view (RBAC matrix, HITL queue, 3-tier audit log, replay tests) hidden from the default clinic-facing sidebar
- `clinic` — clinic display name (also scopes `localStorage` and derives `tenantId` & booking domain if omitted)
- `branch` — branch or suite subtitle
- `domain` — custom booking portal domain shown in the portal chip
- `staff` — operator / medical director display name
- `brand` — custom product title shown in the browser tab
- `accent` — 6-digit hex brand accent color (e.g. `1E3A5F` or `#1E3A5F`)
- `view` — deep-link tab (`overview`, `inbox`, `schedule`, `patients`, `portal`, `settings`, or `ops` which enables `dev=1`)

---

## What's Inside the Sandbox

- **Plain-English Front-Desk Overview:** `Booked Revenue`, `Recovered Revenue` (after-hours + waitlist), `Confirmed for Today`, and `Ad-to-Booked Rate` (`11s avg reply`), plus a simple `Unconfirmed / Confirmed` bookings list.
- **Omnichannel AI Inbox:** Instagram DM, SMS, and Missed-Call-to-SMS threads with clinical contraindication auto-pause, human takeover handoff, and inline 1-tap booking confirmation cards.
- **Schedule & Waitlist Auto-Backfill:** Room/device locking, 1-click cancel & fill waitlist, ranked matching, and 15-minute SMS claim offers.
- **Passwordless Booking Link & QR Standee:** Streamlined 3-step booking flow (`Treatment -> Date & Time -> Contact + Consent`), SMS verification, clinic-approved post-booking prep note, RFC 5545 `.ics` download, and a real ISO/IEC 18004 SVG QR encoder (preserves white-label link params safely).
- **Technical Governance View (`?dev=1`):** Kept out of the everyday clinic workspace — shows enforced `Owner / MD` vs `Front Desk` RBAC matrix, Global AI Kill-Switch, HITL approval queue, idempotency replay check, 503 retry simulation, and correlated 3-tier (`Write -> Read-Back Verify -> PII-Masked Audit Log`) trace inspector for technical buyers and agency partners.

---

## Production Architecture & Compliance Boundary

When deployed for paying clinics or agency partners behind a live backend, this frontend connects to:

- **Cloud Firestore + Google Cloud Identity Platform (Firebase Auth) + Cloud Run / Cloud Functions** — GCP HIPAA BAA-eligible services (Firebase Realtime Database and Firebase Hosting are *not* used for HIPAA-regulated clinic workloads).
- **Strict Zero-PHI Chat Boundary:** Messaging channels (ManyChat, Instagram DM, Facebook Messenger, WhatsApp) handle pre-booking logistics only — approved price lists/FAQs, slot checks, optional booking/deposit links, and rescheduling. No diagnoses, charts, or card numbers enter chat payloads.
- **3-Tier Verified External Sync:** Every booking executes `Write (Google Calendar + Google Sheets with idempotency key) -> Post-Write Read-Back Verification -> Append-Only PII-Masked Audit Log`.
- **Anti-EMR Scope:** Stays strictly a lightweight conversion and scheduling layer in front of existing clinic calendars/EMRs.
