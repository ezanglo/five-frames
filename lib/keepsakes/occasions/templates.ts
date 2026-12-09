import type { ComponentType } from "react";
import type { FullSetProps, SingleProps } from "./kit";
import { BIRTHDAY_FULL_SET_TEMPLATES, BIRTHDAY_SINGLE_TEMPLATES } from "./birthday-templates";
import { CHRISTMAS_FULL_SET_TEMPLATES, CHRISTMAS_SINGLE_TEMPLATES } from "./christmas-templates";
import { CHRISTENING_FULL_SET_TEMPLATES, CHRISTENING_SINGLE_TEMPLATES } from "./christening-templates";
import { DEBUT_FULL_SET_TEMPLATES, DEBUT_SINGLE_TEMPLATES } from "./debut-templates";
import { PARTY_FULL_SET_TEMPLATES, PARTY_SINGLE_TEMPLATES } from "./party-templates";
import { CORPORATE_FULL_SET_TEMPLATES, CORPORATE_SINGLE_TEMPLATES } from "./corporate-templates";
import { REUNION_FULL_SET_TEMPLATES, REUNION_SINGLE_TEMPLATES } from "./reunion-templates";
import { WEDDING_FULL_SET_TEMPLATES, WEDDING_SINGLE_TEMPLATES } from "./wedding-templates";

/**
 * Every occasion's own templates (D33), by occasion-scoped id. `SingleKeepsake` / `FullSetKeepsake`
 * draw Other's original styles themselves and look everything else up here.
 */
export const OCCASION_SINGLE_TEMPLATES: Record<string, ComponentType<SingleProps>> = {
  ...WEDDING_SINGLE_TEMPLATES,
  ...DEBUT_SINGLE_TEMPLATES,
  ...BIRTHDAY_SINGLE_TEMPLATES,
  ...CHRISTMAS_SINGLE_TEMPLATES,
  ...CHRISTENING_SINGLE_TEMPLATES,
  ...PARTY_SINGLE_TEMPLATES,
  ...CORPORATE_SINGLE_TEMPLATES,
  ...REUNION_SINGLE_TEMPLATES,
};

export const OCCASION_FULL_SET_TEMPLATES: Record<string, ComponentType<FullSetProps>> = {
  ...WEDDING_FULL_SET_TEMPLATES,
  ...DEBUT_FULL_SET_TEMPLATES,
  ...BIRTHDAY_FULL_SET_TEMPLATES,
  ...CHRISTMAS_FULL_SET_TEMPLATES,
  ...CHRISTENING_FULL_SET_TEMPLATES,
  ...PARTY_FULL_SET_TEMPLATES,
  ...CORPORATE_FULL_SET_TEMPLATES,
  ...REUNION_FULL_SET_TEMPLATES,
};
