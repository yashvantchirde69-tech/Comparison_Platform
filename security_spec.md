# Security Specification — MyPlatform

## 1. Data Invariants
1. **Default Deny**: No Firestore path is readable or writable unless explicitly matched and permitted.
2. **PII Isolation**: User profiles (`/users/{userId}`) and all private user subcollections (`savedComparisons`, `favourites`, `watchlist`, `watchHistory`, `recentlyViewed`) are strictly accessible only to `request.auth.uid == userId` or verified admins.
3. **Zero Self-Assigned Privilege**: Users creating their own `/users/{userId}` document must set `role == 'user'` and cannot modify `role` on update. Admin status requires either a trusted `/admins/{uid}` record or the bootstrapped verified email (`chirdeyashvant@gmail.com` with `email_verified == true`).
4. **Admin-Only Catalog Mutations**: `categories`, `providers`, `catalogItems`, `ottTitles`, `siteSettings`, `seedMeta`, `admins`, and `adminLogs` can only be written by verified admins. Public visitors can read only published/active catalog records.
5. **Enquiry Write-Only for Public**: Anyone may submit a strictly validated enquiry with `status == 'new'`. Reading, listing, updating, or deleting enquiries is restricted strictly to admins.
6. **Temporal & Boundary Integrity**: All `createdAt`, `updatedAt`, `viewedAt`, `grantedAt`, and `seededAt` timestamps must match `request.time`. All IDs match `^[a-zA-Z0-9_-]+$` (`<= 128` chars), and every string and array enforces explicit length caps.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Unauthenticated write to `/catalogItems/item-1` -> **DENIED**
2. Regular user attempting to create `/users/{uid}` with `role: "admin"` -> **DENIED**
3. Regular user attempting to update own `/users/{uid}` changing `role` to `"admin"` -> **DENIED**
4. Regular user reading another user's `/users/otherUid` or `/users/otherUid/savedComparisons/c1` -> **DENIED**
5. Unverified email matching admin email (`email_verified: false`) writing to `/siteSettings/global` -> **DENIED**
6. Shadow field injection on `/enquiries/e1` (`isVerified: true`) -> **DENIED**
7. Enquiry created with pre-escalated `status: "resolved"` -> **DENIED**
8. Saved comparison containing > 4 items (`itemIds.size() == 5`) -> **DENIED**
9. Client-spoofed `createdAt` timestamp not equal to `request.time` -> **DENIED**
10. ID poisoning with 500-char or slash-containing document ID -> **DENIED**
11. Unauthenticated `list` on `/enquiries` or `/users` -> **DENIED**
12. Owner mutating `ownerId` or `createdAt` on `/users/{uid}/favourites/{itemId}` -> **DENIED**
