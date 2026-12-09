import type { ShopOption } from "@/types/shopAdvisor";

export interface OptionDraft {
  key: string;
  id?: number;
  option_name: string;
  price: string;
  sku: string;
}

let draftSeq = 0;

export function createOptionDraft(o?: Partial<ShopOption>): OptionDraft {
  return {
    key: `opt-${++draftSeq}`,
    id: o?.id,
    option_name: o?.option_name ?? "",
    price: o?.price ?? "",
    sku: o?.sku ?? "",
  };
}
