import baidu from "@lobehub/icons-static-svg/icons/baidu.svg?inline";
import bytedance from "@lobehub/icons-static-svg/icons/bytedance-color.svg?inline";
import claude from "@lobehub/icons-static-svg/icons/claude-color.svg?inline";
import claudeCode from "@lobehub/icons-static-svg/icons/claudecode-color.svg?inline";
import codex from "@lobehub/icons-static-svg/icons/codex-color.svg?inline";
import cohere from "@lobehub/icons-static-svg/icons/cohere-color.svg?inline";
import deepseek from "@lobehub/icons-static-svg/icons/deepseek-color.svg?inline";
import google from "@lobehub/icons-static-svg/icons/google-color.svg?inline";
import grok from "@lobehub/icons-static-svg/icons/grok.svg?inline";
import hunyuan from "@lobehub/icons-static-svg/icons/hunyuan-color.svg?inline";
import kimi from "@lobehub/icons-static-svg/icons/kimi.svg?inline";
import ling from "@lobehub/icons-static-svg/icons/ling-color.svg?inline";
import liquid from "@lobehub/icons-static-svg/icons/liquid.svg?inline";
import meta from "@lobehub/icons-static-svg/icons/meta-color.svg?inline";
import minimax from "@lobehub/icons-static-svg/icons/minimax-color.svg?inline";
import mistral from "@lobehub/icons-static-svg/icons/mistral-color.svg?inline";
import nova from "@lobehub/icons-static-svg/icons/nova-color.svg?inline";
import nvidia from "@lobehub/icons-static-svg/icons/nvidia-color.svg?inline";
import openai from "@lobehub/icons-static-svg/icons/openai.svg?inline";
import perplexity from "@lobehub/icons-static-svg/icons/perplexity-color.svg?inline";
import qwen from "@lobehub/icons-static-svg/icons/qwen-color.svg?inline";
import sakana from "@lobehub/icons-static-svg/icons/sakana.svg?inline";
import stepfun from "@lobehub/icons-static-svg/icons/stepfun-color.svg?inline";
import upstage from "@lobehub/icons-static-svg/icons/upstage-color.svg?inline";
import zai from "@lobehub/icons-static-svg/icons/zai.svg?inline";
import type { ProviderId } from "#bridge/providers.ts";
import openRouterDark from "#renderer/brands/assets/openrouter-dark.svg?inline";
import openRouterLight from "#renderer/brands/assets/openrouter-light.svg?inline";

type Logo = { type: "color"; light: string; dark: string } | { type: "monochrome"; src: string };

function color(light: string, dark = light): Logo {
  return { type: "color", light, dark };
}

function monochrome(src: string): Logo {
  return { type: "monochrome", src };
}

const providerLogos: Record<ProviderId, Logo> = {
  openrouter: color(openRouterLight, openRouterDark),
  codex: color(codex),
  claude: color(claudeCode),
};

export const logos: Partial<Record<string, Logo>> = {
  ...providerLogos,
  amazon: color(nova),
  anthropic: color(claude),
  baidu: monochrome(baidu),
  bytedance: color(bytedance),
  cohere: color(cohere),
  deepseek: color(deepseek),
  google: color(google),
  inclusionai: color(ling),
  liquid: monochrome(liquid),
  meta: color(meta),
  minimax: color(minimax),
  mistral: color(mistral),
  moonshot: monochrome(kimi),
  nvidia: color(nvidia),
  openai: monochrome(openai),
  perplexity: color(perplexity),
  qwen: color(qwen),
  sakana: monochrome(sakana),
  stepfun: color(stepfun),
  tencent: color(hunyuan),
  upstage: color(upstage),
  xai: monochrome(grok),
  zai: monochrome(zai),
};
