import { getMember } from "../../../lib/auth/member";
import SellerForm from "../seller-form";
export const metadata = { title: "판매자 등록 | Café Recipe" };
export default async function Page() {
  const { db, user } = await getMember();
  if (!user) return <SellerForm member={null} />;
  const result = await db
    .from("seller_applications")
    .select("status")
    .eq("user_id", user.id)
    .maybeSingle();
  if (result.error) return <SellerForm member={null} />;
  const settings = result.data
    ? { data: null, error: null }
    : await db
        .from("member_settings")
        .select("nickname,bank,account_number,account_holder")
        .eq("user_id", user.id)
        .maybeSingle();
  return (
    <SellerForm
      key={result.data?.status ?? "new"}
      initialStatus={result.data?.status ?? null}
      member={
        settings.error
          ? null
          : {
              settings: settings.data,
              name: user.user_metadata.full_name || "",
              email: user.email || "",
              phone: user.user_metadata.contact_phone || "",
            }
      }
    />
  );
}
