export const PERIODS = ["入社1週目", "入社2週目", "入社3週目", "1ヶ月目", "2ヶ月目", "3ヶ月目以降"] as const;
export type Period = (typeof PERIODS)[number];

/** 営業事務で伸ばしたい力 */
export const SKILLS = ["進行・納期の管理", "メール対応", "電話対応", "社内システム操作", "その他"] as const;
export type Skill = (typeof SKILLS)[number];

export const GOAL_STATUSES = ["未着手", "進行中", "要フォロー", "達成"] as const;
export type GoalStatus = (typeof GOAL_STATUSES)[number];

export const SEVERITIES = ["低", "中", "高"] as const;
export type Severity = (typeof SEVERITIES)[number];

export const FRICTION_STATUSES = ["未対応", "指導反映済み", "手順書更新済み", "解決した"] as const;
export type FrictionStatus = (typeof FRICTION_STATUSES)[number];

export interface Trainee {
  id: string;
  name: string;
  startDate: string; // YYYY-MM-DD
}

export interface Guide {
  id: string;
  title: string;
  skill: Skill;
  period: Period;
  tools: string;
  steps: string[];
  tips: string;
  faqs: { q: string; a: string }[];
  updatedAt: string;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  period: Period;
  /** 入社日から何日後までに達成してほしいか */
  dueDays: number;
  guideId: string | null;
}

export interface Progress {
  goalId: string;
  traineeId: string;
  status: GoalStatus;
  percent: number;
  memo: string;
}

export interface Advice {
  id: string;
  date: string;
  text: string;
}

export interface Friction {
  id: string;
  /** 誰の声か。匿名のときは null */
  traineeId: string | null;
  /** 新人の一覧にいない人（削除した人など）の名前 */
  speaker?: string;
  guideId: string | null;
  date: string;
  /** 新人の言葉（原文）。登録後は変更しない */
  quote: string;
  /** 何につまずいたか（細かい分類）。空なら原文から自動で決める */
  point?: string;
  severity: Severity;
  status: FrictionStatus;
  /** 解決した日。「解決した」のときだけ入る */
  solvedAt?: string;
  /** 指導者だけの覚え書き */
  memo: string;
  /** 声への返事・助言 */
  advices: Advice[];
}

/** 担当客先と、1か月あたりのおおよその件数 */
export interface Client {
  id: string;
  name: string;
  /** 担当する新人。決まっていなければ null */
  traineeId: string | null;
  orders: number;
  purchases: number;
  /** 見積・納期回答・問い合わせ */
  inquiries: number;
}

export interface AppData {
  version: 1;
  trainees: Trainee[];
  guides: Guide[];
  goals: Goal[];
  progress: Progress[];
  frictions: Friction[];
  clients: Client[];
  /** 1人が1か月に受け持つ件数の目安 */
  standardLoad: number;
}
