import { useState } from "react";
import { SegmentedControl } from "@hjmds/react-native/inputs";
import { defineHjmDesignProfile, type HjmDesignProfile } from "@hjmds/design-contracts/design-profile";
import { previewProductInput, productDesignOptions, type PreviewProductDesign } from "../../shared/product-design";

// Resolved once so that switching the product never hands the provider a new object for the same choice.
export const productDesigns: Readonly<Record<PreviewProductDesign, HjmDesignProfile>> = {
  default: defineHjmDesignProfile(previewProductInput("default")),
  "field-notes": defineHjmDesignProfile(previewProductInput("field-notes")),
};

/** The product choice of one preview; changing it never remounts the preview's own state. */
export function useProductDesign(initial: PreviewProductDesign = "default") {
  const [product, setProduct] = useState<PreviewProductDesign>(initial);
  const option = productDesignOptions.find(item => item.id === product)!;
  const next = () => setProduct(current => current === "default" ? "field-notes" : "default");
  return { product, label: option.label, design: productDesigns[product], setProduct, next };
}

export function ProductDesignControl({ label, value, onChange }: { label: string; value: PreviewProductDesign; onChange: (value: PreviewProductDesign) => void }) {
  return <SegmentedControl label={label} items={productDesignOptions.map(option => ({ value: option.id, label: option.label }))} value={value}
    onValueChange={next => { const option = productDesignOptions.find(item => item.id === next); if (option) onChange(option.id); }} />;
}
