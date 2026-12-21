# Security Specification — EKASA Firestore Rules

## 1. Data Invariants
1. All Firestore writes require an authenticated user with a verified email (`request.auth.token.email_verified == true`).
2. User profile documents at `/users/{userId}` can only be read or modified by that exact user (`request.auth.uid == userId`) or a verified Admin (`archpointskill@gmail.com` or `/admins/{uid}`). Users cannot self-escalate their `role` field to `Admin`.
3. Every `/users/{userId}/chatSessions/{sessionId}` and nested `/messages/{messageId}` strictly validates parent ownership via `get(/users/$(userId))` on writes and enforces `resource.data.userId == request.auth.uid` on list queries without using `get()` inside `allow list`.
4. Voice logs (`/users/{userId}/voiceLogs/{logId}`) and synced member snapshots (`/workspaceRecords/{recordId}`) belong strictly to `userId` / `ownerId == request.auth.uid` (with Admin read/correct override), enforcing strict string length limits, enum allowlists, and `request.time` server timestamp integrity.
5. Full EKASA persistent workspace documents live under `/ekasaWorkspaces/{workspaceId}` and its subcollections (`members`, `assessments`, `reports`, `sessions`, `activities`, `payments`, `prospects`, `settings`), stored as native Firestore Maps and Lists (no JSON strings, no raw base64 image blobs).
6. Every subcollection write under `/ekasaWorkspaces/{workspaceId}` verifies parent workspace existence via `exists(/databases/$(database)/documents/ekasaWorkspaces/$(workspaceId))`, restricts access strictly to the workspace owner (`workspaceId == request.auth.uid`) or verified Admin, enforces `ownerId == workspaceId` and `id == recordId`, and enforces `request.time` timestamp integrity and immutable fields (`id`, `ownerId`, `createdAt`).
7. Unmatched paths fall through to the global catch-all `allow read, write: if false;`.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Unauthenticated read/write**: `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified email token spoofing Admin email**: `token.email == 'archpointskill@gmail.com'`, `token.email_verified == false` -> `PERMISSION_DENIED`.
3. **Self-privilege escalation on User create**: User sets `role: 'Admin'` in `/users/{uid}` -> `PERMISSION_DENIED`.
4. **Shadow key injection ("Ghost field")**: Payload adds `isAdmin: true` or `shadowFlag: 1` to `/workspaceRecords/{id}` or `/ekasaWorkspaces/{uid}/members/{id}` -> `PERMISSION_DENIED` (`hasOnly` check).
5. **Cross-user PII read**: Signed-in User B tries `get('/users/userA')` or `get('/ekasaWorkspaces/userA/members/m1')` -> `PERMISSION_DENIED`.
6. **Cross-user collection list scrape**: Signed-in User B queries `/workspaceRecords` or `/ekasaWorkspaces/userA/members` without matching `ownerId` -> `PERMISSION_DENIED`.
7. **Orphaned subcollection write without parent**: Write to `/users/{uid}/chatSessions/missing/messages/m1` or `/ekasaWorkspaces/{uid}/members/m1` when parent workspace doc does not exist -> `PERMISSION_DENIED` (`exists()` parent check).
8. **ID Poisoning**: Document ID contains `/` or >128 chars or spaces -> `PERMISSION_DENIED` (`isValidId`).
9. **Denial of Wallet string overflow**: `ChatMessage.text` > 12,000 chars or `EkasaCloudDoc.label` > 160 chars or `record.keys().size()` > 100 -> `PERMISSION_DENIED`.
10. **Client timestamp forgery**: `createdAt` or `updatedAt` set to past/future timestamp instead of `request.time` -> `PERMISSION_DENIED`.
11. **Immutable owner hijack on update**: User updates `ownerId` or `createdAt` on `/workspaceRecords/{id}` or `/ekasaWorkspaces/{uid}/reports/{id}` -> `PERMISSION_DENIED`.
12. **Terminal state bypass**: Non-admin attempts to modify a `'Closed'` workspace record -> `PERMISSION_DENIED`.
