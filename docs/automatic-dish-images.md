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
Do not activate any billable integration under the current user preference. The code includes a fail-closed optional Vercel AI Gateway endpoint for a future separately approved configuration. It needs an authorized active Supabase project, the migration in `server/migrations/recipe-image.sql`, an allowlist of signed-in Supabase user UUIDs and a dedicated key with a verified provider hard cap. The server checks `RECIPE_IMAGE_ENABLED`, `RECIPE_IMAGE_GATEWAY_CAPPED`, `RECIPE_IMAGE_GATEWAY_KEY`, `RECIPE_IMAGE_SUPABASE_SERVICE_KEY`, `RECIPE_IMAGE_USER_IDS` and `RECIPE_IMAGE_MONTHLY_LIMIT`. Never set these or run the migration without authorization. No keys in source. The atomic reservation counts every attempted image including failures. Provider pricing can change; a count cap is not a financial hard cap without a verified provider cap. No runtime configuration was changed.

An account-restricted preview is not a public reviewed recipe. Preserve the publication gate and human image check even when a runtime generator is available.
