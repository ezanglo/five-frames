import { CORPORATE_CONFERENCE_FULL_SET, CORPORATE_CONFERENCE_SINGLE } from "./corporate-conference";
import { CORPORATE_GALA_FULL_SET, CORPORATE_GALA_SINGLE } from "./corporate-gala";
import { CORPORATE_REPORT_FULL_SET, CORPORATE_REPORT_SINGLE } from "./corporate-report";

/**
 * Corporate (D34, provisional): the three collections' templates. D33's conference-kit styles are
 * retired with their ids (listed in `corporate.ts`).
 */
export const CORPORATE_SINGLE_TEMPLATES = {
  ...CORPORATE_GALA_SINGLE,
  ...CORPORATE_CONFERENCE_SINGLE,
  ...CORPORATE_REPORT_SINGLE,
};

export const CORPORATE_FULL_SET_TEMPLATES = {
  ...CORPORATE_GALA_FULL_SET,
  ...CORPORATE_CONFERENCE_FULL_SET,
  ...CORPORATE_REPORT_FULL_SET,
};
