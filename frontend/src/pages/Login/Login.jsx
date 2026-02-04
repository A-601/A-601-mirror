import { useEffect } from "react";
import UserBackground from "../../components/Login/loginBackground";
import LoginForm from "../../components/Login/LoginForm";
import { playLoginBgm } from "../../utils/bgm";

export default function Login() {
  useEffect(() => {
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = "auto";
    document.documentElement.style.overflow = "auto";

    playLoginBgm();

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, []);

  return (
    <UserBackground>
      <LoginForm />
    </UserBackground>
  );
}
