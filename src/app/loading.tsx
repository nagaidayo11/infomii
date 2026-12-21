import { landingLanguage } from "@/lib/lp/language";
import { GlobalLoadingClient } from "@/components/app/GlobalLoadingClient";

export default async function GlobalLoading() {
  return <GlobalLoadingClient lang={await landingLanguage()} />;
}
