import { MetadataRoute } from "next"
import { getTranslations } from "next-intl/server"
import { routing } from "@/i18n/routing"
import { getBaseUrl } from "@/utils/url"

const manifest = async (): Promise<MetadataRoute.Manifest> => {
  const t = await getTranslations({
    locale: routing.defaultLocale,
    namespace: "Manifest",
  })

  return {
    name: t("Ganeshyoga Booking System (GBS)"),
    start_url: getBaseUrl(),
    theme_color: "#72fa78",
  }
}

export default manifest
