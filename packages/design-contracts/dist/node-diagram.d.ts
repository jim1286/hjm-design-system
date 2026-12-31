export type DiagramNode = Readonly<{
    id: string;
    /** At most two lines are drawn; the whole text is spoken. */
    label: string;
    /** One smaller line under the label (a role, a year). */
    detail?: string | undefined;
}>;
/** From the upper (or earlier) node to the lower (or later) one. */
export type DiagramLink = Readonly<{
    from: string;
    to: string;
}>;
export type DiagramDirection = "down" | "right";
export type DiagramPoint = Readonly<{
    x: number;
    y: number;
}>;
export type DiagramEngines = Readonly<{
    /** Centres of a forest's nodes, `along` counted in rows. `step` is the distance between the centres of neighbours. */
    tree(rows: readonly Readonly<{
        id: string;
        parent: string | null;
    }>[], step: Readonly<{
        across: number;
        along: number;
    }>): readonly Readonly<{
        id: string;
        across: number;
        along: number;
    }>[];
    /** Centres and bends of any graph. */
    layered(input: Readonly<{
        boxes: readonly Readonly<{
            id: string;
            width: number;
            height: number;
        }>[];
        /** `rows` is how many rows lower the end must be at least. */
        links: readonly (DiagramLink & Readonly<{
            rows: number;
        }>)[];
        direction: DiagramDirection;
        gapAcross: number;
        gapAlong: number;
    }>): Readonly<{
        centres: ReadonlyMap<string, DiagramPoint>;
        bends: readonly (readonly DiagramPoint[])[];
    }>;
}>;
export type ResolvedNodeDiagram = Readonly<{
    width: number;
    height: number;
    /** Top-left corners, in the order the nodes were given. */
    nodes: readonly (DiagramNode & DiagramPoint)[];
    links: readonly (DiagramLink & Readonly<{
        path: string;
        end: DiagramPoint; /** It runs against the direction (a loop). */
        back: boolean;
    }>)[];
}>;
export declare const nodeDiagramRecipe: {
    /** Every box has one size, so rows line up and a long name does not push its cousins apart. Three fit a phone's width. */
    readonly node: {
        readonly width: 100;
        readonly height: 44;
        readonly detailHeight: 64;
        readonly paddingX: 8;
        readonly radius: "md";
        readonly border: 1;
        readonly selectedBorder: 2;
    };
    /** `layered` is wider: two bars and the drop between them have to fit. */
    readonly gap: {
        readonly across: 16;
        readonly along: 32;
        readonly layered: 40;
    };
    readonly line: {
        readonly width: 2;
        readonly color: Readonly<{
            source: "theme";
            key: "borderControl";
            alpha?: number;
        }>;
        readonly corner: 12;
        readonly arrow: 8;
    };
    readonly surface: Readonly<{
        source: "theme";
        key: "bg";
        alpha?: number;
    }>;
    readonly border: Readonly<{
        source: "theme";
        key: "border";
        alpha?: number;
    }>;
    readonly selected: Readonly<{
        source: "theme";
        key: "contentBrand";
        alpha?: number;
    }>;
    readonly pressedOpacity: 0.86;
    /** Beyond this nobody reads it on a phone, and the layered layout starts to hold up the first frame. */
    readonly maxNodes: 60;
};
export declare function resolveNodeDiagram(nodes: readonly DiagramNode[], links: readonly DiagramLink[], direction: DiagramDirection, engines: DiagramEngines): ResolvedNodeDiagram;
//# sourceMappingURL=node-diagram.d.ts.map