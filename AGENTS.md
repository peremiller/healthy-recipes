# Project agent instructions

<!-- BEGIN: graphify-airllm -->
## Graphify + AirLLM workflow

- A current Graphify knowledge graph is required for repository work. Retrieve the newest successful `graphify-*` workflow artifact or use `graphify-out/graph.json` before broad raw-file searches.
- Run a scoped `graphify query "<question>"`, `graphify path`, or `graphify explain` before broad codebase analysis. Verify important conclusions against source locations and distinguish `EXTRACTED` from `INFERRED` relationships.
- If the graph is absent or stale, run Graphify locally or dispatch the **Graphify Knowledge Graph** workflow. Keep `graphify-out/` out of source control.
- Prefer AirLLM for local or self-hosted open-model inference only when the project has a compatible Python server, worker, desktop, or batch runtime plus adequate compute and disk.
- Do not bundle AirLLM into browser JavaScript, static sites, mobile clients, or Vercel/edge-only functions. Put inference behind a provider-neutral Python service and keep model caches, tokens, and layer shards out of source control.
- If the task does not involve LLM inference, do not add AirLLM as a dependency; preserve this rule for future AI features.
<!-- END: graphify-airllm -->


## Finished-dish image workflow (free/included generation only)
- Every new reviewed recipe must receive an appropriate finished-dish illustration, distinct and matched to its actual ingredients and cooking steps. Run `npm run recipe:image-queue` after adding recipes, and use the available included ChatGPT ImageGen tool with each returned recipe-specific prompt. Never use a paid model, paid API, or metered generation unless the user separately changes this requirement. Do not substitute unrelated photos or ingredient boards as finished dishes.
- Visually inspect each generated candidate against the actual recipe. Register a matching local WebP with `node scripts/register-recipe-image.mjs "<exact recipe name>" /path/to/dish.webp --confirmed`. Source-controlled recipe additions must pass the existing reviewed publication gate before deployment.
- For private site drafts, the queue and optional local image attachment preserve exact recipe matching. Automatic runtime generation must stay disabled unless an included/free runtime service can be verified and explicitly configured. A failed/unconfigured service must never trigger a paid request.

- Process eligible private requests through the Recipes page's included ChatGPT handoff only when the same authorized device and included generation tool are available. Verify exact request key, ingredient/method match, and successful attachment; never promote a private draft or overwrite an existing image. The deployed paid-generation API is hard-disabled regardless of environment flags.

- For paired cross-device image jobs use ONLY the isolated `public.nourishplan_included_image_queue` and `nourishplan_image_private.enrollment` on authorized free project `vletjcnxcsqerfgrpisg`. Do not touch Network Diagram tables, enrollment secrets, original paused planner cloud, unrelated projects or billing. Claim a valid pending job using a lease, verify the exact key and visually check included ImageGen output before guarded completion. Browser independent; no paid service.
