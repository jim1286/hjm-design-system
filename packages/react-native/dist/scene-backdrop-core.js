import { jsx as _jsx } from "react/jsx-runtime";
import { ProductScene, SceneHost } from "./internal/scene-host.js";
/**
 * SceneBackdropCore (beta): SceneBackdrop for the product's own scene, without the named ones and so without Skia. Draw with
 * Views, SVG or Skia; the clock, its stopping rules and the fade are here.
 */
export function SceneBackdropCore({ renderScene, sceneKey, resolutionScale = 1, ...host }) {
    return _jsx(SceneHost, { ...host, draw: (clock, reduced) => clock.size.width === 0 || clock.size.height === 0 ? null
            : _jsx(ProductScene, { render: renderScene, sceneKey: sceneKey, resolutionScale: resolutionScale, reduced: reduced, clock: clock }) });
}
//# sourceMappingURL=scene-backdrop-core.js.map