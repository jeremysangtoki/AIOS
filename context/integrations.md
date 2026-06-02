# Integrations

<!-- This file maps every tool and service your business uses.
     It is read by /connect-data to wire up your data layer.
     Run /setup or /build-context to populate this file interactively. -->

_Last updated: [Date]_

---

## Integration Status

| Service | Category | Purpose | Data Pattern | Connection | Status | Priority |
|---------|----------|---------|--------------|------------|--------|----------|
| Supabase | Database | Core data layer | — | Native | Pending setup | High |
| [Add your tools here — /setup will walk you through this] | | | | | | |

**Data Pattern key:**
- `Append-only` — Records pile up over time and past ones don't change (call recordings, emails, transactions)
- `Ever-changing` — Information changes in place (SOPs, calendar, current pipeline state)
- `Both` — Has both patterns (CRM: records added AND updated; Slack: messages pile up AND channel activity changes)

---

## Connection Priority Order

[After /setup, this section will list your integrations in the order they should be connected, based on which data has the highest value for your business decisions.]

---

## Environment Variables Needed

```bash
# Core
ANTHROPIC_API_KEY=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
VOYAGE_API_KEY=

# Add your service-specific keys here as you connect each integration
```

---

## Notes

[Any context about specific integrations — limitations, workarounds, access restrictions.]
