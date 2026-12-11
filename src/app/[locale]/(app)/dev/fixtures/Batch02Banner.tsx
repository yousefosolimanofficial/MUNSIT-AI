/** Development-only fixture banner shared by the Batch 02 fixture pages. */
const BANNER = {
  ar: "معاينة تطوير فقط — بيانات تجريبية وليست بيانات مستخدم حقيقية.",
  en: "Development preview only — sample fixtures, not real user data.",
} as const;

export function FixtureBanner({ locale }: { locale: string }) {
  return (
    <p
      role="note"
      data-fixture-banner=""
      className="rounded-md bg-semantic-warning px-md py-xs text-center text-dashboard-button text-on-accent"
    >
      {BANNER[locale === "en" ? "en" : "ar"]}
    </p>
  );
}
