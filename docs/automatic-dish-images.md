# Finished-dish image generation

**Current policy: free or included generation only. Paid generation is disabled.** ChatGPT's included image-generation tool is available to the assistant during recipe authoring, not as an unauthenticated website API.

## New reviewed catalog recipes
1. Add the recipe definition, including measured ingredients and method.
2. Run `npm run recipe:image-queue`. Each missing image has a recipe-specific finished-dish prompt. Generate it with included ChatGPT ImageGen; visually inspect it.
3. Register the matching WebP with the existing reviewed-image registration command. The production build fails if a reviewed recipe lacks its reviewed image. No image is generated merely by reloading the site.

## New private recipes
- The automatic finished-dish illustration option is selected by default for new drafts. A matching reviewed/user-confirmed image takes precedence. New saved drafts queue by full recipe content; edits invalidate their cached image.
- The deployed runtime cannot directly access ChatGPT's included image generator. Until a free included runtime is verified, the app shows an explicit pending/disabled state and offers a copyable prompt and a local, visually confirmed image upload. The ingredient board is explicitly not a finished dish. Existing reviewed images are unchanged.
- Local previews are cached separately from nutrition and grocery data; manually attached images stay on that device. Generated previews do not certify medical suitability or serving sizes.

## Optional runtime integration (disabled)
Do not activate any billable integration under the current user preference. The historical Vercel AI Gateway handler is retained only for tests and future separately approved development. The deployed endpoint is hard-disabled regardless of environment configuration; enabling paid generation would require an explicitly approved source change. It needs an authorized active Supabase project, the migration in `server/migrations/recipe-image.sql`, an allowlist of signed-in Supabase user UUIDs and a dedicated key with a verified provider hard cap. The server checks `RECIPE_IMAGE_ENABLED`, `RECIPE_IMAGE_GATEWAY_CAPPED`, `RECIPE_IMAGE_GATEWAY_KEY`, `RECIPE_IMAGE_SUPABASE_SERVICE_KEY`, `RECIPE_IMAGE_USER_IDS` and `RECIPE_IMAGE_MONTHLY_LIMIT`. Do not set these or run the migration. They do not enable the deployed endpoint. No keys in source. The atomic reservation counts every attempted image including failures. Provider pricing can change; a count cap is not a financial hard cap without a verified provider cap. No runtime configuration was changed.

An account-restricted preview is not a public reviewed recipe. Preserve the publication gate and human image check even when a runtime generator is available.

## Included ChatGPT queue handoff
The Recipes page now lists pending opted-in private requests from the browser's current recipe collection. An included ChatGPT task can read the exact request JSON from that visible panel when the authorized browser/device is connected, generate the finished dish with the included image tool, visually verify it and import result JSON (recipeId, requestKey, image data URL) through the matching row. Imports must match the full current recipe, cannot overwrite an existing image, do not publish private recipes and persist on that device. Without the same authorized device and the included image tool, leave requests queued. Do not copy private request data into public source or initiate any paid service.
