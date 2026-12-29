import Recovery from "../auth/recovery";
export const metadata = { title: "이메일 찾기" };
export default function Page() {
  return <Recovery mode="email" />;
}
