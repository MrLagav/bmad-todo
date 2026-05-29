# PRD Quality Review — TodoApp

## Overall verdict

This is a clean, well-scoped PRD for a learning/portfolio project that does its job well: a developer could pick it up tomorrow and build without ambiguity on the vast majority of decisions. The primary gaps are a few under-specified FRs that lack testable acceptance criteria and minor boilerplate in the NFR section that adds no information for this project type.

---

## 1. Decision-readiness — adequate

The product thesis is stated clearly, the stack is decided, scope boundaries are explicit, and the out-of-scope list is unusually thorough for a hobby project. Trade-off framing (why not cloud, why no auth) is implicit in the Problem Statement but not spelled out as explicit decisions — acceptable at this stakes level. The single decision that is not surfaced: whether optimistic updates (NFR-1.1) should be rolled back on failure or silently accepted — this affects both frontend architecture and UX.

### Findings
- **medium** No explicit UI framework version pinned (§ 6 Tech Stack) — React 18 vs 19 has material differences (concurrent features, server components); an unspecified version leaves an open decision for the architect. *Fix:* Add version columns to the Tech Stack table.
- **low** Optimistic update failure policy undefined (§ 5 NFR-1.1 + § 3 F6) — FR-6.3 handles API errors but does not address the optimistic-update-rollback path. *Fix:* Add a one-line policy: "On API failure following an optimistic update, the UI reverts the change and surfaces the error state per FR-6.3."
- **low** PATCH endpoint semantics underspecified (§ 4 API Design) — "Update text, status, or order" implies partial updates but doesn't call out whether the payload is JSON Merge Patch, a custom partial schema, or requires all fields. *Fix:* Add a one-sentence note: "PATCH accepts a partial JSON body; only provided fields are updated."

---

## 2. Substance over theater — strong

The vision statement earns its place: the "clean middle ground" framing is specific to this product (locally-run, no login, database-backed) and would not swap verbatim into an unrelated PRD. The Problem Statement names the two failure modes it is avoiding (too bloated, too ephemeral) and names the exact constraint being optimized (single `docker compose up`). This is substantive, not ceremonial.

The counter-metric at the end of § 7 ("success is not measured by feature count") is genuinely useful signal for a portfolio project — it tells a future contributor not to pad scope.

### Findings
- **medium** NFR-2.1 is pure boilerplate (§ 5 Maintainability) — "Clear separation between frontend, backend, and data layers" is true of every layered web app and gives the architect no actionable constraint. *Fix:* Replace with a concrete boundary rule, e.g. "No business logic in React components; all state mutations flow through a dedicated API client module."
- **low** NFR-4.2 is redundant (§ 5 Extensibility) — "The API is designed to be stateless and user-agnostic at the data layer for v1" restates the implication of NFR-4.1 and § 8 Out of Scope. *Fix:* Collapse into NFR-4.1 or delete.

---

## 3. Strategic coherence — strong

The product has a clear thesis (minimal, local, developer-grade task management with no unnecessary surface area), all seven feature sets serve that thesis, and the success metrics validate it. The out-of-scope list is coherent — every excluded item would introduce the "bloat" the PRD is explicitly avoiding. The counter-metric reinforces the thesis from a quality assurance angle.

Minor: F5 (Responsive UI) is the one feature that feels slightly adjacent to the "developer running locally on a laptop" persona described in § 2, where desktop-only would be adequate. The inclusion is defensible (portfolio credibility), but the rationale is not stated.

### Findings
- **low** F5 rationale not surfaced (§ 3 F5, § 2 Target User) — Mobile responsiveness is not obviously required by a developer running the app locally; the rationale (portfolio signal, future flexibility) is implicit. *Fix:* Add a one-line note: "Mobile viewport support included to demonstrate responsive design capability; not a primary use-case constraint."

---

## 4. Done-ness clarity — adequate

Most FRs are testable as written. FR-1.3 (inline edit), FR-2.1 (drag-and-drop), and FR-3.1 (clear completed) are clear enough that an engineer would not misinterpret them. FR-6.3 is the weak spot: "without crashing or displaying raw error details" is partially testable (no crash = observable, no stack trace = observable) but does not specify what the user should see — a toast, an inline message, a modal?

### Findings
- **high** FR-6.3 error state is under-specified (§ 3 F6) — "An error state is shown" and "without displaying raw error details" tells engineers what NOT to do but not what to do. This will generate a design decision mid-sprint. *Fix:* Specify the error pattern: "A non-blocking error message is displayed inline (e.g., banner or inline text) with a human-readable description. Stack traces and raw JSON are never shown."
- **medium** FR-1.3 inline edit exit behavior undefined (§ 3 F1) — "Edit the text inline" does not specify how the edit is committed (Enter key? blur? Save button?) or cancelled (Escape? Cancel button?). *Fix:* Add: "Edit is committed on Enter or focus-loss; cancelled on Escape; empty text reverts to the previous value."
- **medium** FR-2.1 drag-and-drop trigger undefined (§ 3 F2) — On mobile (per F5), drag-and-drop is a recognized UX problem; no fallback is specified. *Fix:* Clarify: "Drag-and-drop is the primary reorder mechanism on desktop; mobile reorder behavior is acceptable to defer to v2." (Or specify a touch-compatible library.)
- **low** FR-6.1 empty state (§ 3 F6) — "An empty state is shown" lacks the distinction between zero todos ever created vs. zero active todos when filter is applied (no filter exists in v1, so this is low risk, but worth a note). *Fix:* Clarify: "Empty state applies when the todo list contains no items."

---

## 5. Scope honesty — strong

The Out of Scope section (§ 8) is explicit and comprehensive. The v1 boundary is well-drawn. The assumption that this is a single-user application with no auth is called out in both the Problem Statement and the API Design section. NFR-4.1 acknowledges the future-auth scenario without over-engineering for it.

One assumption that is implicit but not tagged: the app will run on localhost only (no network-accessible deployment). This is reasonable but relevant to a CORS policy decision.

### Findings
- **low** CORS/localhost assumption not tagged (§ 4 API Design, § 5) — The PRD implies localhost-only but does not state it. If the app is ever accessed from a different machine on the local network (e.g., tablet on the same Wi-Fi), CORS is a live issue. *Fix:* Add to § 8 or § 5: "Application is designed for localhost access only; cross-origin or network-accessible deployment is out of scope for v1."

---

## 6. Downstream usability — strong

Architecture and story creation can source-extract cleanly from this PRD. The API table in § 4 is ready to become an OpenAPI spec. The FR numbering (F1–F7, FR-x.x) is consistent and referenceable. The Tech Stack table maps directly to service definitions in a Docker Compose file. NFRs have enough specificity (80% coverage, < 200ms, pytest/Jest) to become acceptance criteria in stories.

The one gap that will cause downstream friction is the under-specified FR-6.3 and FR-1.3 noted above — a UX designer or developer will need to resolve these before implementation.

### Findings
- **medium** No data model sketch (§ 4 API Design) — The API table implies a Todo entity with at least `id`, `text`, `completed`, and `order` fields, but no schema is shown. An architect will infer this correctly, but an explicit field list would eliminate a round-trip question. *Fix:* Add a minimal data model note under § 4: "Todo entity: `id` (UUID), `text` (string, required), `completed` (boolean, default false), `order` (integer, used for sort position)."
- **low** No request/response example for bulk delete (§ 4 API Design) — `DELETE /todos?completed=true` is unusual (DELETE with query params and body-less filter) and may raise implementation questions. *Fix:* Add a one-line note: "The `completed=true` query parameter acts as a filter; no request body is required."

---

## 7. Shape fit — strong

The PRD is correctly shaped for this product type. A capability spec (feature list + API contract + NFRs) is the right artifact for a single-user local tool. User journeys would be overhead. Personas are kept minimal (one paragraph, which is right). The level of detail — more than a README, less than an enterprise PRD — matches the stakes perfectly.

The success metrics in § 7 are behavioral and observable rather than KPI-flavored, which is appropriate for a portfolio project. The 80% coverage target and the 30-minute onboarding target are the right kind of concrete for this scope.

### Findings
- **low** Success metric 1 is partially redundant with FR list (§ 7) — "A user can complete all core actions" is a summary of FRs, not an independent metric. It reads more like an acceptance test than a success metric. This is fine for a portfolio project; no action required, but worth noting.

---

## Mechanical notes

- FR numbering is internally consistent (F1–F7, FR-1.x through FR-7.x). No gaps or duplicates.
- NFR numbering is internally consistent (NFR-1.x through NFR-5.x).
- "Optimistic updates" is introduced in NFR-1.1 without definition — fine for a developer audience, but worth a parenthetical if this feeds into a story for a less technical reader.
- The `PATCH /todos/{id}` endpoint covers text, status, and order. The bulk delete uses a query param on DELETE. Both are slightly non-standard REST conventions; a note in the API section that these are intentional would prevent an architect from "correcting" them.
- "Muted colour" in FR-4.1 uses British spelling; consistent with a single-author document, no issue.
