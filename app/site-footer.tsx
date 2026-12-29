import { brandName } from "../lib/brand";
import { Wordmark } from "./wordmark";
import { PolicyLinks } from "./policies/shared";
import { Localized } from "./localized";
export default function SiteFooter() {
  return (
    <footer>
      <div className="wrap">
        <Wordmark />
        <h2>
          <Localized text={["회사 소개", "About us"]} />
        </h2>
        <p>
          <Localized
            text={[
              `${brandName} Studio는 음료와 디저트 레시피를 만드는 사람과 찾는 사람을 연결합니다.`,
              `${brandName} Studio connects café creators with people looking for their recipes.`,
            ]}
          />
        </p>
        <PolicyLinks />
        <small>
          <Localized
            text={[
              `데모 회사 정보 · ${brandName} Studio`,
              `Demo company information · ${brandName} Studio`,
            ]}
          />{" "}
          · hello@cafeflavors.example
        </small>
      </div>
    </footer>
  );
}
