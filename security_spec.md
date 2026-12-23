# Security Specification — ضحكني DZ

## Data Invariants
1. **PII Isolation**: User emails and private preferences reside strictly in `/users/{userId}` (owner-only read/write). `/publicProfiles/{userId}` never stores email or phone fields.
2. **Ownership Integrity**: Every document written to `/users/{userId}/**` must satisfy `request.auth.uid == userId` and `incoming().userId == userId`. Every created post or comment must satisfy `incoming().authorId == request.auth.uid`.
3. **Public Feed Boundaries**: All `list` queries on `/posts` and `/posts/{postId}/comments` enforce `resource.data.visibility == 'public'` (or author ownership), preventing private record scraping.
4. **Immutable Metadata**: `createdAt`, `authorId`, `postId`, `userId`, and `reporterId` cannot be altered on update.
5. **Bounded Payloads & IDs**: All path variables and ID fields match `^[a-zA-Z0-9_\-]+$` and are `<= 128` chars. All strings have explicit `.size()` ceilings.
6. **Verified Accounts**: Standard mutations require `request.auth.token.email_verified == true`.
7. **Action-Based Reaction Updates**: Non-authors updating `/posts/{postId}` may only adjust `reactionsCount`, `dislikesCount`, or `commentsCount` by at most `±1` per write.

## Dirty Dozen Adversarial Payloads
1. Spoofed `authorId` on `POST /posts/p1` (`authorId: "victim-uid"`). -> DENIED
2. Shadow field `isVerified: true` on `POST /posts/p1`. -> DENIED
3. Oversized ID `/posts/aaaa... (200 chars)`. -> DENIED
4. Unverified email user writing to `/users/{uid}`. -> DENIED
5. Non-owner reading `/users/{otherUid}` (PII email leak). -> DENIED
6. Non-owner reading `/users/{otherUid}/contacts/c1/messages/m1`. -> DENIED
7. Blanket list query on `/posts` including `visibility: "private"` belonging to another user. -> DENIED
8. Non-author changing `title` of `/posts/p1`. -> DENIED
9. Non-author inflating `reactionsCount` from 10 to 9999. -> DENIED
10. Modifying immutable `createdAt` on `/posts/p1`. -> DENIED
11. Injecting email field into `/publicProfiles/{uid}`. -> DENIED
12. Deleting another user's comment under `/posts/p1/comments/c1`. -> DENIED
