# METRICS.md

BillShrink is a low-frequency, high-intent lead-generation tool: engineering teams audit LLM spend a few times a quarter, not daily. Classic DAU/retention metrics mislead here, so we optimize for **qualified intent and sharing**.

## North Star Metric

**Qualified reports shared or converted to booked calls per week**

A report counts as *qualified* when total identified savings exceed `$1,000/month` (or monthly spend exceeds `$2,000/month`). It converts when the visitor either clicks **Copy link / Post to X**, submits the post-results email form with a work domain, or clicks **Book a call with Meterline**.

## Three Input Metrics

1. **Calculator completion rate** (`reports_created / calculate_page_views`): measures whether users find the form low-friction enough to submit. Split by path (`demo`, `ai_intake`, `manual`) to verify whether plain-English intake actually helps completion.
2. **Share & email-delivery rate** (`(share_clicks + lead_submits) / qualified_reports_viewed`): tests whether results feel credible and screenshot-worthy enough to forward internally during budget reviews.
3. **Intake fallback & accuracy rate** (`intake_confirmed / intake_attempted` and `intake_errors / intake_attempted`): tracks whether the optional Gemini parser saves time without forcing users to fight bad inferences or hit daily spend caps.

## What to Instrument First

Start with minimal, privacy-safe event logging (no prompt text, no raw IPs, no emails in analytics):

- `landing_cta_click` (property: `target = calculator | demo`)
- `intake_completed` / `intake_failed` (property: `error_code`)
- `intake_confirmed` (property: `edited_field_count`)
- `report_created` (properties: `line_count`, `verdict`, `source`)
- `report_shared` (property: `channel = copy_link | x`)
- `lead_submitted` (properties: `verdict`, `spend_band`, `email_sent`)
- `booking_cta_click` (property: `verdict`)
- `alert_signup_submitted` (property: `verdict`)

## Pivot Threshold

After **6 weeks** and at least **200 completed reports** (or **50 qualified reports**):

- If **qualified share + lead conversion stays below 5%** *or* **0 booked calls occur**, stop adding features and interview users who abandoned `/r/[id]` to diagnose whether the barrier is pricing trust, missing providers/models, or weak positioning around Meterline committed capacity.
- If **AI intake confirmation falls below 50%** while manual completion thrives, simplify or remove the LLM intake step rather than increasing `LLM_DAILY_CAP_USD`.
