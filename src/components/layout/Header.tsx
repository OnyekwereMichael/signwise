import { SITE_NAME } from "../../config/site";
import { Link } from "react-router";
import { useAuth } from "../../features/auth/hooks/useAuth";
import Button from "../ui/Button";
import logo from "../../../public/favicon.svg";

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5 text-lg leading-none font-semibold tracking-tight">
 <img src={logo}  width={36} height={36} alt="" />     
      {SITE_NAME}
    </span>
  );
}

export default function Header() {
  const { user } = useAuth();
  return (
    <header>
      <div className="mx-auto flex w-full max-w-[1160px] items-center justify-between px-5 py-5 sm:px-6">
        <Link to="/" aria-label={`${SITE_NAME} home`}>
          <Logo />
        </Link>
        <div className="flex items-center gap-2.5">
          {user ? (
            <Button to="/app" size="sm">Open Signwise</Button>
          ) : (
            <>
              <Button href="#join" variant="quiet" size="sm" className="hidden sm:inline-flex">
                Join the waitlist
              </Button>
              <Button to="/login" size="sm">Log in</Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
