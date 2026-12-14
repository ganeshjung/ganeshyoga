import Image from "next/image"
import { getTranslations } from "next-intl/server"
import { SearchParams } from "nuqs/server"
import { Suspense } from "react"
import { Heading } from "@/components/heading"
import { Spinner } from "@/components/spinner"
import { SlotListWithFilter } from "@/features/slot/components/slots/slot-list-with-filter"
import { searchParamsCache } from "@/features/slot/search-params"

type HomePageProps = {
  searchParams: Promise<SearchParams>
}

const HomePage = async ({ searchParams }: HomePageProps) => {
  const t = await getTranslations("HomePage")
  return (
    <div className="flex-1 flex flex-col gap-y-8">
      <Heading title={t("title")} description={t("description")} />

      <div className="flex-1 flex flex-col justify-center items-center">
        <Image src={"/images/ganesh.png"} alt={"no image meer"} height={200} width={420} className="rounded-lg" />
      </div>

      <Suspense fallback={<Spinner />}>
        <SlotListWithFilter
          searchParams={await searchParamsCache.parse(searchParams)}
          byOrganization={false}
          courseTitleFlag={true}
          showSlotsFromPast={false}
          cardAsLinkFlag={true}
          eventFilterFlag={false}
        />
      </Suspense>
    </div>
  )
}

export default HomePage
