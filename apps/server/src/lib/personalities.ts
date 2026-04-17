export type Face = "visible" | "hidden";

export interface PersonalityMeta {
  code: string;
  name: string;
  face: Face;
}

export const VISIBLE_CODES: PersonalityMeta[] = [
  { code: "LNMW", name: "晨雾", face: "visible" },
  { code: "LNMC", name: "晓雪", face: "visible" },
  { code: "LNQW", name: "檐光", face: "visible" },
  { code: "LNQC", name: "月台", face: "visible" },
  { code: "LFMW", name: "晚风", face: "visible" },
  { code: "LFMC", name: "秋汛", face: "visible" },
  { code: "LFQW", name: "灯下", face: "visible" },
  { code: "LFQC", name: "夜露", face: "visible" },
  { code: "SNMW", name: "雾气", face: "visible" },
  { code: "SNMC", name: "北风", face: "visible" },
  { code: "SNQW", name: "阴影", face: "visible" },
  { code: "SNQC", name: "雾", face: "visible" },
  { code: "SFMW", name: "暖灯", face: "visible" },
  { code: "SFMC", name: "寒汀", face: "visible" },
  { code: "SFQW", name: "火种", face: "visible" },
  { code: "SFQC", name: "冬夜", face: "visible" },
];

export const HIDDEN_CODES: PersonalityMeta[] = [
  { code: "MOTH", name: "飞蛾", face: "hidden" },
  { code: "RUST", name: "锈", face: "hidden" },
  { code: "LAMP", name: "忘关的台灯", face: "hidden" },
  { code: "MOSS", name: "苔", face: "hidden" },
  { code: "LOAN", name: "借来的伞", face: "hidden" },
  { code: "SEAL", name: "封蜡", face: "hidden" },
  { code: "KITE", name: "断线的风筝", face: "hidden" },
  { code: "VENT", name: "通风口", face: "hidden" },
  { code: "HUSK", name: "壳", face: "hidden" },
  { code: "CRAT", name: "木箱", face: "hidden" },
  { code: "DRAF", name: "穿堂风", face: "hidden" },
  { code: "EMBR", name: "余烬", face: "hidden" },
  { code: "FOLD", name: "对折", face: "hidden" },
  { code: "FOUR", name: "四点", face: "hidden" },
  { code: "FRAM", name: "相框", face: "hidden" },
  { code: "LEAF", name: "干叶", face: "hidden" },
];

export const ALL_CODES: PersonalityMeta[] = [...VISIBLE_CODES, ...HIDDEN_CODES];
export const CODE_LOOKUP = new Map(ALL_CODES.map((c) => [c.code, c]));
