/**
 * Function schema types for RayfinClient.
 *
 * AUTO-GENERATED — do not edit manually.
 * Re-generated automatically when function source files change.
 *
 * If this file is not updating automatically, run:
 *   rayfin dev functions apply
 *
 * The schema is a closed object type: only the function names listed
 * below are accepted by RayfinClient.functions.<name>.invoke(...).
 * Adding, renaming, or changing the signature of a udf.func() call
 * regenerates this file and surfaces type errors at every consumer.
 *
 * IMPORTANT: This file must NOT import any Node.js packages — it is
 * resolved by the frontend app's TypeScript compiler.
 */

export type AppFunctionsSchema = {
  askWwi: {
    input: { question: string; history: { question: string; answer: string; queries?: undefined | string[] }[] };
    output: { ok: true; answer: string; model: string; queries: { sql: string; rowCount?: undefined | number; error?: undefined | string }[]; usage: { inputTokens: number; outputTokens: number; modelCalls: number; estimatedCostUsd: number } } | { ok: false; code: 'INVALID_INPUT' | 'SECRET_NOT_CONFIGURED' | 'UNKNOWN_STAGE' | 'WAREHOUSE_UNAVAILABLE' | 'AUTHENTICATION_FAILED' | 'PROVIDER_REJECTED' | 'PROVIDER_TIMEOUT'; message: string };
  };
};
