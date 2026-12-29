"use client";
import { useState, useEffect, useRef } from "react";
import { FiChevronDown, FiMenu, FiX, FiUser } from "react-icons/fi";
import Link from "next/link";
import { browserClient, browserAuth } from "../lib/auth/browser";
import { groups, labels, productListHref } from "./catalog";
import { useCatalogSession } from "./catalog-session";
import { useLanguage } from "./language";
import { Wordmark } from "./wordmark";
const countries = [
  { language: 0, code: "kr", label: "KO" },
  { language: 1, code: "us", label: "EN" },
] as const;

function LanguageLabel({ country }: { country: (typeof countries)[number] }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        aria-hidden="true"
        className={`country-flag flag-${country.code}`}
      />
      {country.label}
    </span>
  );
}

export default function SiteHeader({
  active,
}: {
  active: "home" | "products" | "notices" | "other";
}) {
  const { memberId, setPage } = useCatalogSession();
  const [adminId, setAdminId] = useState("");
  useEffect(() => {
    if (!memberId) return;
    let active = true;
    void browserClient()
      .from("admin_users")
      .select("role")
      .eq("user_id", memberId)
      .maybeSingle()
      .then(({ data }) => {
        if (active) setAdminId(data?.role === "super_admin" ? memberId : "");
      });
    return () => {
      active = false;
    };
  }, [memberId]);
  const logoutDialog = useRef<HTMLDialogElement>(null);
  const [logoutError, setLogoutError] = useState(false);

  async function logout() {
    const progress = logoutDialog.current;
    if (!progress || progress.open) return;
    if (
      !window.confirm(t("로그아웃 하시겠습니까?", "Would you like to log out?"))
    )
      return;
    setLogoutError(false);
    progress.showModal();
    const [result] = await Promise.allSettled([
      browserAuth().signOut({ scope: "local" }),
      new Promise<void>((resolve) => window.setTimeout(resolve, 1000)),
    ]);
    if (result.status === "rejected" || result.value.error) {
      progress.close();
      setLogoutError(true);
      return;
    }
    progress.close();
    window.alert(t("로그아웃 되었습니다.", "You are logged out."));
    window.location.replace("/");
  }
  const [lang, setLang] = useLanguage();
  const [scrolled, setScrolled] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [menu, setMenu] = useState("");
  const header = useRef<HTMLElement>(null);
  const t = (ko: string, en: string) => (lang ? en : ko);
  useEffect(() => {
    const scroll = () => setScrolled(window.scrollY > 16);
    scroll();
    const close = (event: PointerEvent) => {
      if (!header.current?.contains(event.target as Node)) {
        setMenu("");
        setMobile(false);
      }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        const trigger = header.current?.querySelector<HTMLButtonElement>(
          '.navdrop button[aria-expanded="true"], .mobile-button[aria-expanded="true"]',
        );
        trigger?.focus();
        setMenu("");
        setMobile(false);
      }
    };
    window.addEventListener("scroll", scroll, { passive: true });
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("scroll", scroll);
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang ? "en" : "ko";
  }, [lang]);
  function dropdownEvents(name: string) {
    return {
      onPointerEnter: (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.pointerType === "mouse") setMenu(name);
      },
      onPointerLeave: (e: React.PointerEvent<HTMLDivElement>) => {
        if (
          e.pointerType === "mouse" &&
          !e.currentTarget.querySelector(".dropdown :focus")
        )
          setMenu((current) => (current === name ? "" : current));
      },
      onBlur: (e: React.FocusEvent<HTMLDivElement>) => {
        if (!e.currentTarget.contains(e.relatedTarget))
          setMenu((current) => (current === name ? "" : current));
      },
    };
  }
  return (
    <>
      <header
        ref={header}
        className={active !== "home" || scrolled || mobile ? "solid" : ""}
      >
        <div className="bar">
          <Link href="/" aria-label={t("홈", "Home")}>
            <Wordmark />
          </Link>
          <button
            className="mobile-button"
            aria-expanded={mobile}
            aria-controls="navigation"
            onClick={() => {
              setMobile(!mobile);
              setMenu("");
            }}
          >
            {mobile ? (
              <FiX size={22} aria-hidden="true" />
            ) : (
              <FiMenu size={22} aria-hidden="true" />
            )}
            <span className="sr-only">{t("메뉴", "Menu")}</span>
          </button>
          <nav
            id="navigation"
            aria-label={t("주 메뉴", "Main menu")}
            className={mobile ? "open" : ""}
          >
            <div className="navdrop" {...dropdownEvents("recipe")}>
              <Link
                href="/products"
                aria-current={active === "products" ? "page" : undefined}
                className="inline-flex"
                onFocus={() => setMenu("recipe")}
                onClick={() => {
                  setMenu("");
                  setMobile(false);
                  setPage(1);
                }}
              >
                {t("상품목록", "Products")}
              </Link>
              {(menu === "recipe" || mobile) && (
                <div className="dropdown">
                  {groups
                    .filter((g) => g !== "all")
                    .map((g) => (
                      <Link
                        key={g}
                        href={productListHref(g)}
                        onClick={() => {
                          setMobile(false);
                          setMenu("");
                        }}
                      >
                        {labels[g][lang]}
                      </Link>
                    ))}
                </div>
              )}
            </div>
            <Link
              href="/notices"
              aria-current={active === "notices" ? "page" : undefined}
              onClick={() => {
                setMobile(false);
                setMenu("");
              }}
            >
              {t("공지사항", "Notices")}
            </Link>
            {memberId ? (
              <div className="navdrop">
                <button
                  aria-label={t("계정", "Account")}
                  aria-expanded={menu === "account"}
                  onClick={() => setMenu(menu === "account" ? "" : "account")}
                >
                  <FiUser size={22} aria-hidden="true" />
                </button>
                {logoutError && (
                  <p role="alert">
                    {t(
                      "로그아웃을 다시 시도해 주세요.",
                      "Please try logging out again.",
                    )}
                  </p>
                )}
                {menu === "account" && (
                  <div className="dropdown">
                    <Link
                      href="/mypage"
                      onClick={() => {
                        setMenu("");
                        setMobile(false);
                      }}
                    >
                      {t("마이페이지", "My page")}
                    </Link>
                    {adminId === memberId && (
                      <Link
                        href="/admin"
                        prefetch={false}
                        onClick={() => {
                          setMenu("");
                          setMobile(false);
                        }}
                      >
                        {t("관리자 페이지", "Admin")}
                      </Link>
                    )}
                    <button onClick={() => void logout()}>
                      {t("로그아웃", "Log out")}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                onClick={() => {
                  setMobile(false);
                  setMenu("");
                }}
              >
                {t("로그인", "Log in")}
              </Link>
            )}
            <div
              className="navdrop language-menu"
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget))
                  setMenu((current) => (current === "country" ? "" : current));
              }}
            >
              <button
                aria-label={
                  t("언어 선택", "Select language") +
                  ", " +
                  countries[lang].label
                }
                className="inline-flex items-center gap-1"
                aria-expanded={menu === "country"}
                onClick={() =>
                  setMenu((current) => (current === "country" ? "" : "country"))
                }
              >
                <LanguageLabel country={countries[lang]} />
                <FiChevronDown size={13} aria-hidden="true" />
              </button>
              {menu === "country" && (
                <div className="dropdown">
                  {countries.map((country) => (
                    <button
                      key={country.code}
                      aria-current={lang === country.language || undefined}
                      onClick={(e) => {
                        e.currentTarget
                          .closest(".navdrop")
                          ?.querySelector("button")
                          ?.focus();
                        setLang(country.language);
                        setMenu("");
                      }}
                    >
                      <LanguageLabel country={country} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </nav>
        </div>
      </header>
      <dialog
        ref={logoutDialog}
        className="logout-progress"
        aria-label={t("로그아웃 중", "Logging out")}
        onCancel={(event) => event.preventDefault()}
      >
        <span className="logout-spinner" aria-hidden="true" />
      </dialog>
    </>
  );
}
