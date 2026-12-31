import { type ColorReference } from "./color-references.js";
export type SceneBackdropName = "rain" | "snow" | "stars" | "waves" | "bubbles" | "leaves" | "petals";
export type SceneBackdropStrength = "soft" | "strong";
export type SceneBackdropDescriptor = Readonly<{
    scene: SceneBackdropName;
    strength?: SceneBackdropStrength | undefined;
    color?: ColorReference | undefined;
}>;
export declare const sceneBackdropRecipe: {
    /** What a scene is drawn in, unless the product names a color. The ground is always the theme's own. */
    readonly colors: {
        rain: Readonly<{
            source: "accent";
            key: "info";
            alpha?: number;
        }>;
        snow: Readonly<{
            source: "accent";
            key: "info";
            alpha?: number;
        }>;
        stars: Readonly<{
            source: "accent";
            key: "warning";
            alpha?: number;
        }>;
        waves: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        bubbles: Readonly<{
            source: "accent";
            key: "info";
            alpha?: number;
        }>;
        leaves: Readonly<{
            source: "accent";
            key: "attention";
            alpha?: number;
        }>;
        petals: Readonly<{
            source: "theme";
            key: "danger";
            alpha?: number;
        }>;
    };
    /** `soft` leaves body text on it readable; `strong` is for a scene with little or large text over it. */
    readonly strengths: {
        soft: number;
        strong: number;
    };
    readonly defaults: {
        readonly strength: SceneBackdropStrength;
    };
    /** Seconds. The picture shown when motion is reduced: every scene has all its parts in view here. */
    readonly stillTime: 4;
    /** Seconds after which the clock starts over: phones lose the fraction of a larger number and the motion would stutter. */
    readonly period: 1800;
};
export declare function resolveSceneBackdrop({ scene, strength, color }: SceneBackdropDescriptor): {
    readonly shader: `
uniform float2 size;
uniform float t;
uniform float3 color;
uniform float strength;
float hash(float2 p) { p = fract(p * float2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float dotAt(float2 d, float r) { return 1.0 - smoothstep(r - 0.6, r + 0.6, length(d)); }
${string}
half4 main(float2 xy) { float a = clamp(scene(xy), 0.0, 1.0) * strength; return half4(half3(color * a), half(a)); }
`;
    readonly strength: number;
    readonly color: ColorReference;
};
//# sourceMappingURL=scene-backdrop.d.ts.map