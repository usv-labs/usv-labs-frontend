import {
  parseAsArrayOf,
  parseAsInteger,
  parseAsString,
  useQueryStates,
} from "nuqs";

/**
 * State of the labs list kept in the URL, so a reload or a shared link shows
 * the same results: /labs?search=Corp+C&min_capacity=20&equipment=<id>,<id>&page=2
 */
const parsers = {
  search: parseAsString.withDefault(""),
  min_capacity: parseAsInteger,
  equipment: parseAsArrayOf(parseAsString).withDefault([]),
  page: parseAsInteger.withDefault(1),
};

export type LaboratoryFilters = {
  /** at least this many seats; null = any */
  minCapacity: number | null;
  /** equipment ids; the lab must have all of them */
  equipmentIds: string[];
};

export function useLaboratoryFilters() {
  // typing in the search box must not add a history entry per letter
  const [state, setState] = useQueryStates(parsers, { history: "replace" });

  // a hand-edited link may hold values the API refuses (422): ignore them
  const minCapacity =
    state.min_capacity !== null && state.min_capacity >= 1
      ? state.min_capacity
      : null;
  const page = state.page >= 1 ? state.page : 1;
  const filters: LaboratoryFilters = {
    minCapacity,
    equipmentIds: state.equipment,
  };
  const activeFilters = (minCapacity !== null ? 1 : 0) + state.equipment.length;

  return {
    search: state.search,
    filters,
    page,
    /** number of filters set (not counting the search) */
    activeFilters,
    /** any change of search or filters goes back to the first page */
    setSearch: (search: string) =>
      setState({ search: search || null, page: null }),
    setFilters: (changes: Partial<LaboratoryFilters>) =>
      setState({
        ...("minCapacity" in changes && { min_capacity: changes.minCapacity }),
        ...("equipmentIds" in changes && {
          equipment: changes.equipmentIds?.length ? changes.equipmentIds : null,
        }),
        page: null,
      }),
    setPage: (target: number) => setState({ page: target > 1 ? target : null }),
    /** «Șterge filtrele»: search and filters back to empty */
    clearAll: () =>
      setState({
        search: null,
        min_capacity: null,
        equipment: null,
        page: null,
      }),
  };
}
