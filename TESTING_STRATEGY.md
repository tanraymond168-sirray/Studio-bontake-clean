# Application Testing Strategy

This document outlines the testing requirements for ensuring the stability, compliance, and reliability of the Bontake platform. All critical features must have corresponding tests before being deployed to production.

## 1. Unit Tests

Unit tests should be written for all critical business logic, especially in the service layer.

- **`reconciliationLockLogic()`**: Must have tests to verify that it correctly prevents modifications to transactions within a locked period.
- **`aiDecisionLogging()`**: Must verify that the `addAuditLog` function is called with the correct `reasonCode`, `confidence`, and other metadata when an AI model makes a decision.
- **`calculateCashFlow()`**: Must have tests to ensure transactions are correctly categorized into Operating, Investing, and Financing activities.
- **`generateReconciliationReportData()`**: The data preparation function for the audit export must be unit tested to ensure all required fields (balances, itemized lists) are present.

## 2. Integration Tests

Integration tests should verify the interaction between different components of the system.

- **Period Locking**: An end-to-end test should simulate a user attempting to edit a reconciled transaction from a locked period and verify that the action is blocked by the UI and the API.
- **AI Audit Trail**: An integration test must confirm that when the `PolicyAdvisor` component flags a duplicate, a corresponding log entry is created in the audit service with the correct structured data.
- **Role-Based Access**: Tests must confirm that a user with the "Employee" role receives a 403 Forbidden error when attempting to access an admin-only endpoint like `/api/v1/control/settings`.

## 3. End-to-End (E2E) Tests

Automated E2E tests should simulate key user workflows.

- **Full Reconciliation Workflow**: A test script should simulate the entire process:
  1. A `Preparer` uploads a statement.
  2. The `Preparer` runs AI matching.
  3. A `Reviewer` logs in, verifies the data, enters the bank balance.
  4. The `Reviewer` successfully locks the period.
  5. The `Reviewer` successfully triggers an audit report export.

## 4. Disaster Recovery Testing

- **Quarterly Manual Restore**: The disaster recovery plan requires a quarterly manual test. This involves:
  1. Taking a manual snapshot of the production Firestore database.
  2. Restoring the backup to a separate, isolated testing environment.
  3. Verifying data integrity by running a series of automated checks against the restored data.
  4. Documenting the outcome of the test.
