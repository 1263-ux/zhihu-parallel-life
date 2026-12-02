/**
 * Isolated Character / IP Layer (Portability Layer #6)
 *
 * Official Liu Kanshan IP is permitted exclusively during the Zhihu Hackathon S3
 * and must not be used commercially post-hackathon (per hackathon.md).
 * Isolating all character copy, palette, and avatar resolution in this module
 * lets the app switch cleanly to an original public-domain companion in 1 line.
 */

export interface CompanionCharacterConfig {
  id: "liukanshan" | "paperfox";
  name: string;
  roleTitle: string;
  motto: string;
  scarfColor: string;
  surfaceTint: string;
  borderTint: string;
  avatarAssetPath: string;
  ipNotice: string;
  openingGreeting: string;
  spectrumLeadIn: string;
}

export const LIUKANSHAN_CHARACTER: CompanionCharacterConfig = {
  id: "liukanshan",
  name: "刘看山",
  roleTitle: "平行绘本 · 证据守门人",
  motto: "只评判证据，不评判选择",
  scarfColor: "#4A89DC",
  surfaceTint: "#F3F7FB",
  borderTint: "#B8CEE4",
  avatarAssetPath: "art/liukanshan-placeholder.svg",
  ipNotice: "刘看山官方 IP 仅用于知乎黑客松参赛演示 · 角色层支持一键无损切换",
  openingGreeting:
    "借真实走过这条路的人留下的原话，我们先在纸上把未来五年预演一遍。折角背后，都是没加滤镜的真话。",
  spectrumLeadIn:
    "高赞故事往往属于走通的人；但那些只有几赞的低语里，藏着大多数人真实的日常。",
};

export const PAPERFOX_ALT_CHARACTER: CompanionCharacterConfig = {
  id: "paperfox",
  name: "纸鸢向导",
  roleTitle: "平行书签观察员",
  motto: "只呈现样本，不替你做决定",
  scarfColor: "#D9A441",
  surfaceTint: "#FBF5F0",
  borderTint: "#DFC1B5",
  avatarAssetPath: "art/companion-fox-generic.svg",
  ipNotice: "开源可商用自有角色层（赛后无损切换模式）",
  openingGreeting:
    "写下你此刻的犹豫吧，我们把知乎亲历者的欢喜与叹息折进这四页水彩画里。",
  spectrumLeadIn:
    "把聚光灯移开一点，去听听那些没有几百赞、却认认真真活过的普通样本。",
};

export function getActiveCharacter(useAlt = false): CompanionCharacterConfig {
  return useAlt ? PAPERFOX_ALT_CHARACTER : LIUKANSHAN_CHARACTER;
}
