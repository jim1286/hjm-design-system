// SortableCollection (2027-01-01): one set of reorder numbers for the Web renderer and both Native renderers, which had
// drifted apart (lift 1.1 with the other rows at half opacity on Native, no lift at all on the Web).
import { motion } from "./foundations.js";
export const sortableRecipe = {
    /** The picked row grows this much. Lift is carried by size only: the other rows keep full opacity. */
    liftedScale: 1.03,
    othersOpacity: 1,
    /** How long a row takes to reach its lifted size. */
    pickUp: motion.fast,
    /** How long the released row takes to settle in its slot. */
    drop: motion.normal,
    /** How long the other rows take to make room. */
    shift: motion.normal,
};
//# sourceMappingURL=sortable.js.map