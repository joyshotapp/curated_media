# n8n Workflows - Local Runnable Notes

## Runtime mode
- Set env `APP_MODE=local` and `USE_MOCK_SERVICES=true` for local simulation.
- Set `USE_MOCK_SERVICES=false` to call real providers.

## Import order
1. `T03_RSS_Ingest_Workflow.json`
2. `T04_Cleaning_Subworkflow.json`
3. `T05_Understanding_Enrichment_Workflow.json`
4. `T07A_PreGeneration_Proposal_Approval_Workflow.json`
5. `T06_Personalized_Generation_MVP.json`
6. `T07_PostGeneration_CrossReview_Workflow.json`
7. `T09_PreSend_Manual_Check_Gate_Workflow.json`
8. `T08_Resend_Delivery_Workflow.json`

## Retry / fallback conventions
- Every HTTP request node should set timeout 20s and retry 2 times in n8n UI.
- On failure, write record to `ingest_runs` or `newsletter_reviews` with status `failed`.
- If proposal is not approved, stop flow and notify approver.
- If review gate fails, route to rewrite branch instead of send branch.

## Mock payload contracts
- Enrichment result:
  - `topics[]`, `entities[]`, `importance_score`, `summary`
- Review result:
  - `numeric_mismatch_count`, `unsupported_claims_count`, `citation_missing_count`
- Send result:
  - `status`, `provider_message_id`, `response_payload`
