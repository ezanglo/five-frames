import { WEDDING_BOTANICAL_FULL_SET, WEDDING_BOTANICAL_SINGLE } from "./wedding-botanical";
import { WEDDING_EDITORIAL_FULL_SET, WEDDING_EDITORIAL_SINGLE } from "./wedding-editorial";
import { WEDDING_INVITATION_FULL_SET, WEDDING_INVITATION_SINGLE } from "./wedding-invitation";

/**
 * Wedding (D34): the three collections' templates. D33's stationery suite (Arch window, Place
 * card, Invitation, Vellum wrap; Album spread, Gallery wall, Ribbon column, Arch windows) is
 * retired with its ids.
 */
export const WEDDING_SINGLE_TEMPLATES = {
  ...WEDDING_INVITATION_SINGLE,
  ...WEDDING_BOTANICAL_SINGLE,
  ...WEDDING_EDITORIAL_SINGLE,
};

export const WEDDING_FULL_SET_TEMPLATES = {
  ...WEDDING_INVITATION_FULL_SET,
  ...WEDDING_BOTANICAL_FULL_SET,
  ...WEDDING_EDITORIAL_FULL_SET,
};
