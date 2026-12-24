-- Explicit deny policy: only the migration owner and guarded private RPCs may read enrollment.
create policy nourishplan_enrollment_deny on nourishplan_image_private.enrollment
 as restrictive for all to public using(false) with check(false);
