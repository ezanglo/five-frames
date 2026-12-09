import { BIRTHDAY_BALLOON_FULL_SET, BIRTHDAY_BALLOON_SINGLE } from "./birthday-balloon";
import { BIRTHDAY_MILESTONE_FULL_SET, BIRTHDAY_MILESTONE_SINGLE } from "./birthday-milestone";
import { BIRTHDAY_PATISSERIE_FULL_SET, BIRTHDAY_PATISSERIE_SINGLE } from "./birthday-patisserie";

/**
 * Birthday (D34, provisional): the three collections' templates. D33's party-table styles are
 * retired with their ids (listed in `birthday.ts`).
 */
export const BIRTHDAY_SINGLE_TEMPLATES = {
  ...BIRTHDAY_PATISSERIE_SINGLE,
  ...BIRTHDAY_BALLOON_SINGLE,
  ...BIRTHDAY_MILESTONE_SINGLE,
};

export const BIRTHDAY_FULL_SET_TEMPLATES = {
  ...BIRTHDAY_PATISSERIE_FULL_SET,
  ...BIRTHDAY_BALLOON_FULL_SET,
  ...BIRTHDAY_MILESTONE_FULL_SET,
};
