// Contract codes are the stable identifiers of platform-contract.md.
// parseContract() reads titles from the markdown and fails if the two disagree.

export const CONTRACT_CODES = [
  "OP-1", "OP-2", "OP-3", "OP-4", "OP-5", "OP-6",
  "EV-1", "EV-2", "EV-3", "EV-4",
  "NF-1", "NF-2", "NF-3", "NF-4", "NF-5", "NF-6", "NF-7", "NF-8", "NF-9", "NF-10",
] as const;

export type ContractCode = (typeof CONTRACT_CODES)[number];

export type ContractGroup = "Operations" | "Events" | "Non-functional";

export interface ContractItem {
  code: ContractCode;
  group: ContractGroup;
  title: string;
  required: string | null;
}

const GROUP: Record<string, ContractGroup> = { OP: "Operations", EV: "Events", NF: "Non-functional" };

export function parseContract(markdown: string): ContractItem[] {
  const rows = [...markdown.matchAll(/^\| ((?:OP|EV|NF)-\d+) \| ([^|]+?) \|(?: ([^|]+?) \|)?$/gm)];
  const items = rows.map(([, code, title, required]) => ({
    code: code as ContractCode,
    group: GROUP[code.slice(0, 2)],
    title: title.trim(),
    required: required ? required.trim() : null,
  }));
  const parsed = items.map((i) => i.code).join(",");
  if (parsed !== CONTRACT_CODES.join(",")) {
    throw new Error(`platform-contract.md codes [${parsed}] do not match CONTRACT_CODES`);
  }
  return items;
}
