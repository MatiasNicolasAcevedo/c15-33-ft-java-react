import { OnDemandDialog } from "../shared/OnDemandDialog";

const loadForms = () => import("./Forms").then((file) => file.default);

/** Ingreso y registro, con las mismas props que `Forms`. */
export const AuthDialog = (props) => {
  const { openLogin, openSignUp, handleOpenLogin, handleOpenSignUp } = props;

  return (
    <OnDemandDialog
      {...props}
      load={loadForms}
      open={openLogin || openSignUp}
      onFail={() => (openLogin ? handleOpenLogin() : handleOpenSignUp())}
    />
  );
};
