import { defineHjmDesignProfile, type HjmDesignProfile } from "@hjmds/design-contracts/design-profile";
import { previewProductInput, type PreviewProductDesign } from "../../../shared/product-design";

/** Resolved once, so a re-render never hands the Provider a new profile object. */
export const previewProfiles: Readonly<Record<PreviewProductDesign, HjmDesignProfile>> = {
  default: defineHjmDesignProfile(previewProductInput("default")),
  "field-notes": defineHjmDesignProfile(previewProductInput("field-notes")),
};
