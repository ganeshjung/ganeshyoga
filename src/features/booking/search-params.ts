import { createSearchParamsCache, parseAsBoolean, parseAsInteger, parseAsIsoDate, parseAsString } from "nuqs/server"

export const searchParser = parseAsString.withDefault("").withOptions({
  shallow: false,
  clearOnDefault: true,
})

// date filter
const fromDate = new Date()
fromDate.setHours(0)
fromDate.setMinutes(0)
fromDate.setSeconds(0)
const toDate = new Date(fromDate).setDate(fromDate.getDate() + 731)

export const dateFilterParser = {
  fromDate: parseAsIsoDate.withDefault(fromDate).withOptions({
    shallow: false,
    clearOnDefault: true,
  }),
  toDate: parseAsIsoDate.withDefault(new Date(toDate)).withOptions({
    shallow: false,
    clearOnDefault: true,
  }),
}

// cancelled bookings are hidden unless the checkbox "Stornierte zeigen" is on
export const showCancelledParser = parseAsBoolean.withDefault(false).withOptions({
  shallow: false,
  clearOnDefault: true,
})

export const paginationParser = {
  page: parseAsInteger.withDefault(0),
  size: parseAsInteger.withDefault(10),
}

export const paginationOptions = {
  shallow: false,
  clearOnDefault: false,
}

export const sortParser = {
  sortKey: parseAsString.withDefault("occurDate"),
  sortValue: parseAsString.withDefault("asc"),
}

export const sortOptions = {
  shallow: false,
  clearOnDefault: false,
}

export const searchParamsCache = createSearchParamsCache({
  search: searchParser,
  ...dateFilterParser,
  showCancelled: showCancelledParser,
  ...paginationParser,
  ...sortParser,
})

export type ParsedSearchParams = Awaited<ReturnType<typeof searchParamsCache.parse>>
