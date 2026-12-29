"use client";
import { useRouter } from "next/navigation";
import Select from "../../select";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { browserClient } from "../../../lib/auth/browser";
import { useLanguage } from "../../language";

export type Profile = {
  user_id: string;
  seller_type: string;
  company_name: string | null;
  representative: string | null;
  business_number: string | null;
};
export default function SellerEditor({
  nickname,
  profile,
}: {
  nickname: string;
  profile: Profile;
}) {
  const [lang] = useLanguage();
  const t = (ko: string, en: string) => (lang ? en : ko);
  const router = useRouter();
  const [type, setType] = useState("individual");
  const dialog = useRef<HTMLDialogElement>(null);
  const [editing, setEditing] = useState(false);
  function openEditor() {
    setFailed(false);
    setType(profile.seller_type);
    setEditing(true);
  }
  useEffect(() => {
    if (editing && !dialog.current?.open) dialog.current?.showModal();
  }, [editing]);
  const [busy, setBusy] = useState(false),
    [failed, setFailed] = useState(false);
  function cancelEdit() {
    if (busy) return;
    dialog.current?.close();
  }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    if (
      !window.confirm(
        t("사업자 정보를 변경하시겠습니까?", "Change your business details?"),
      )
    )
      return;
    const form = e.currentTarget,
      values = new FormData(form),
      v = (name: string) => String(values.get(name) ?? "").trim();
    setBusy(true);
    setFailed(false);
    try {
      const db = browserClient();
      const fields = {
        seller_type: type,
        company_name: type === "individual" ? null : v("company"),
        representative: type === "individual" ? null : v("rep"),
        business_number: type === "individual" ? null : v("number"),
      };
      const { error } = await db
        .from("seller_applications")
        .update(fields)
        .eq("user_id", profile.user_id)
        .select("seller_type,company_name,representative,business_number")
        .single();
      if (error) throw error;
      router.refresh();
      window.alert(
        t("사업자 정보를 변경했습니다.", "Business details updated."),
      );
      dialog.current?.close();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="dashboard-editor" id="seller-information">
      <h2>{t("판매자 정보", "Seller information")}</h2>
      <div className="seller-summary">
        <h3>{t("판매자명", "Seller name")}</h3>
        <div className="seller-value">
          <span>{nickname}</span>
        </div>
      </div>
      <div className="seller-summary">
        <h3>{t("사업자 정보", "Business details")}</h3>
        <div className="seller-value">
          <span>
            {profile.seller_type === "individual"
              ? t("개인", "Individual")
              : profile.seller_type === "company"
                ? t("법인 사업자", "Company")
                : t("개인사업자", "Sole proprietor")}
          </span>
          <button onClick={openEditor}>
            {t("사업자 정보 변경", "Change business details")}
          </button>
        </div>
        {profile.seller_type !== "individual" && (
          <dl>
            <div>
              <dt>{t("상호", "Business name")}</dt>
              <dd>{profile.company_name}</dd>
            </div>
            <div>
              <dt>{t("대표자명", "Representative")}</dt>
              <dd>{profile.representative}</dd>
            </div>
            <div>
              <dt>{t("사업자등록번호", "Registration number")}</dt>
              <dd>{profile.business_number}</dd>
            </div>
          </dl>
        )}
      </div>
      {editing && (
        <dialog
          className="seller-change-dialog"
          ref={dialog}
          aria-labelledby="seller-change-title"
          onClose={() => setEditing(false)}
          onCancel={(event) => {
            event.preventDefault();
            cancelEdit();
          }}
        >
          <form onSubmit={save}>
            <h2 id="seller-change-title">
              {t("사업자 정보 변경", "Change business details")}
            </h2>
            <label>
              {t("정산 주체", "Payout recipient")}
              <Select value={type} onChange={(e) => setType(e.target.value)}>
                <option value="individual">{t("개인", "Individual")}</option>
                <option value="sole_proprietor">
                  {t("개인사업자", "Sole proprietor")}
                </option>
                <option value="company">{t("법인사업자", "Company")}</option>
              </Select>
            </label>
            {type !== "individual" && (
              <>
                <label>
                  {t("상호", "Business name")}
                  <input
                    name="company"
                    required
                    defaultValue={profile.company_name ?? ""}
                    maxLength={100}
                    pattern=".*\S.*"
                  />
                </label>
                <label>
                  {t("대표자명", "Representative")}
                  <input
                    name="rep"
                    required
                    defaultValue={profile.representative ?? ""}
                    maxLength={100}
                    pattern=".*\S.*"
                  />
                </label>
                <label>
                  {t("사업자등록번호", "Business registration number")}
                  <input
                    name="number"
                    required
                    defaultValue={profile.business_number ?? ""}
                    inputMode="numeric"
                    maxLength={10}
                    pattern="[0-9]{10}"
                  />
                </label>
              </>
            )}
            {failed && (
              <p role="alert">
                {t(
                  "저장하지 못했습니다. 입력 내용과 로그인 상태를 확인해 주세요.",
                  "Could not save. Check your details and sign-in status.",
                )}
              </p>
            )}
            <div className="seller-modal-actions">
              <button type="button" disabled={busy} onClick={cancelEdit}>
                {t("취소", "Cancel")}
              </button>
              <button className="seller-submit" disabled={busy}>
                {t("사업자 정보 저장", "Save business details")}
              </button>
            </div>
          </form>
        </dialog>
      )}
    </section>
  );
}
