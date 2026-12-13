import type * as TypeScript from "typescript";

export type EmbeddabilityPresentation = "window" | "contained" | "none";

export type EmbeddabilityRow = Readonly<{
  subpath: string;
  name: string;
  presentation: EmbeddabilityPresentation;
  optionalPeers: readonly string[];
  takesAddress: boolean;
  handsOutRef: boolean;
  evidence: Readonly<{ presentation: readonly string[]; address: readonly string[]; ref: readonly string[] }>;
}>;

export type EmbeddabilityManifest = Readonly<{
  schemaVersion: 1;
  package: string;
  basePeers: readonly string[];
  exports: readonly EmbeddabilityRow[];
}>;

export function buildEmbeddabilityManifest(input: Readonly<{
  ts: typeof TypeScript;
  program: TypeScript.Program;
  packageDirectory: string;
  manifest: Readonly<{
    name: string;
    exports: Record<string, unknown>;
    peerDependencies?: Record<string, string>;
    peerDependenciesMeta?: Record<string, { optional?: boolean }>;
  }>;
}>): EmbeddabilityManifest;
