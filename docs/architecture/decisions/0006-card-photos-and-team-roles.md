# ADR 0006: Card Photos (Supabase Storage) and Team Roles in the CMS

- **Status:** Accepted
- **Date:** 2026-12-08

## Context

The storage provider was left open ("TBD") in the system architecture. The CMS needs photos on
cards, and the app must stay light on data (WebP, low resolution). Editorial rule 6 asks for real,
licensed or public-domain photography and no AI-generated images. Admins also need to give people
CMS roles without running a script.

## Decision

1. **Supabase Storage** for photos in staging and production, called over its REST API with the
   service role key on the server only (no SDK). We already use Supabase for Postgres, so there is no
   new vendor. Development uses a local-disk adapter. Both sit behind `MediaStoragePort`;
   `MEDIA_STORAGE` must be set explicitly in production.
2. **Every upload is re-encoded with sharp**: the file type is checked from its content (JPEG, PNG or
   WebP only), large images are refused before decoding, the photo is resized to at most 1280 px wide,
   saved as WebP at quality 75, and EXIF/GPS metadata is dropped.
3. **A credit, alt text and a licence confirmation are required** for every photo. Photos live in a
   library (`media_assets`); a card points to one (`content_cards.image_id`). A photo used by a card
   can't be deleted. Learners get `image: { url, alt, credit }` on feed cards (optional field, so
   older app caches still parse).
4. **Team page for roles** (`/admin/team`, ADMIN only): LEARNER, EDITOR, MODERATOR or ADMIN. Nobody
   changes their own role and the last admin can't be demoted. Each change and each people-search
   (a sensitive identity lookup) is written to the audit log.

## Consequences

- Production needs a public-read Supabase bucket (default name `media`) and the service role key.
- The mobile app does not show card photos yet; that is app work.
- Verified Expert and Sponsor roles stay out of the Team page until their phases.
