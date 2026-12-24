import { forwardRef, useRef, useState } from "react";
import { Button } from "@material-tailwind/react";
import { useOnDemand } from "../../hooks/useOnDemand";
import { OnDemandNotice } from "../shared/OnDemandNotice";

const loadMenu = () => import("./AccountMenuList").then((file) => file.AccountMenuList);

/** Menú de la cuenta. Se descarga al tocar el botón por primera vez, que entonces pasa a ser el del menú. */
export const AccountMenu = forwardRef(function AccountMenu(_props, button) {
  const [wanted, setWanted] = useState(false);
  const { Component: Menu, isLoading, failed, dismiss } = useOnDemand(loadMenu, wanted, () => setWanted(false));
  const clickDetail = useRef(0);

  if (Menu) return <Menu ref={button} opensOnArrival={wanted} openingDetail={clickDetail.current} />;

  const open = ({ detail }) => {
    clickDetail.current = detail;
    setWanted(true);
  };

  return (
    <>
      <Button ref={button} variant="outlined" className="rounded-full" aria-haspopup="menu" aria-expanded={false} onClick={open}>
        Menu
      </Button>
      <OnDemandNotice isLoading={isLoading} failed={failed} onDismiss={dismiss} />
    </>
  );
});
