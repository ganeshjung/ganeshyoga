import { createParser, createSearchParamsCache } from "nuqs/server"
import { toSlotId } from "@/features/slot/utils/to-slot-id"

export const slotIdParser = createParser({
  parse: (value: string) => toSlotId(value) || null,
  serialize: (value: string) => value,
})
  .withDefault("")
  .withOptions({
    shallow: false,
    clearOnDefault: false,
  })

export const searchParamsCache = createSearchParamsCache({
  slotId: slotIdParser,
})

export type ParsedSearchParams = Awaited<ReturnType<typeof searchParamsCache.parse>>
