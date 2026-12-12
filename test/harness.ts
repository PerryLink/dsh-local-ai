/**
 * Shared test harness: REAL Cordis `Context` and the REAL 0.1.1-rc.2 service
 * seams the plugin consumes — `LlmRuntime`, `SystemPrompt`+`ToolRuntime`,
 * `CommandRuntime`, and the local subprocess provider. Only the network edge
 * (global `fetch`) is scripted, per test.
 * @module dsh-local-ai/test/harness
 */

import { Context } from '@deepseek-ai/cordis'
import LlmRuntime from '@deepseek-ai/dsh-llm'
import SessionProjectionRegistry from '@deepseek-ai/dsh-session-projection'
import PersistedSessionDataService from '@deepseek-ai/dsh-session-data-persisted'
import SystemPrompt from '@deepseek-ai/dsh-system-prompt'
import ToolRuntime from '@deepseek-ai/dsh-tools'
import * as NativeToolRegistry from '@deepseek-ai/dsh-tool-registry-native'
import CommandRuntime from '@deepseek-ai/dsh-commands'
import LocalSubprocessRuntime from '@deepseek-ai/dsh-subprocess-local'

/**
 * Mount the real service seams the plugin injects. `SystemPrompt` is mounted
 * before `ToolRuntime` (its hard dependency).
 * @returns the mounting context.
 */
export async function mountServices(): Promise<Context> {
  const ctx = new Context()
  await ctx.plugin(LlmRuntime)
  // 0.3.0: SessionProjectionRegistry injects `sessionData`, and SystemPrompt/
  // ToolRuntime inject the registry/prompt, so the provider must load first.
  await ctx.plugin(PersistedSessionDataService)
  await ctx.plugin(SessionProjectionRegistry)
  await ctx.plugin(SystemPrompt)
  await ctx.plugin(ToolRuntime)
  // 0.2.2 moved raw batch execution behind a pluggable executor: mounting the
  // tool runtime alone leaves ctx.tools.execute() without a provider.
  await ctx.plugin(NativeToolRegistry)
  await ctx.plugin(CommandRuntime)
  await ctx.plugin(LocalSubprocessRuntime)
  return ctx
}
