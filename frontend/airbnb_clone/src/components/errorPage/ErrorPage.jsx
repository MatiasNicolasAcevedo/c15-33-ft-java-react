import { Button, Card, CardBody, CardFooter, Typography } from "@material-tailwind/react";
import { isRouteErrorResponse, Link, useRouteError } from "react-router-dom";
import LogoIcon from "../../assets/logoicon/LogoIcon";
import errorImage from "../../assets/error.svg";
import { ButtonLink } from "../shared";

export const ErrorPage = () => {
  const error = useRouteError();
  const isNotFound = isRouteErrorResponse(error) && error.status === 404;

  return (
    <main className="box-border flex w-full flex-col items-center p-4 md:p-14">
      <Card className="w-full max-w-lg items-center p-4 text-center">
        <Link to="/" aria-label="Ir al inicio"><LogoIcon /></Link>
        <img src={errorImage} alt="" className="mt-4 w-full rounded-lg" />
        <CardBody>
          <Typography variant="h1" color="blue-gray" className="mb-2 text-xl">
            {isNotFound ? "No encontramos esta página" : "Algo salió mal"}
          </Typography>
          <Typography>
            {isNotFound
              ? "Puede que el enlace esté mal escrito o que la página ya no exista."
              : "Tuvimos un problema al mostrar esta pantalla. Probá recargarla o volvé al inicio."}
          </Typography>
        </CardBody>
        <CardFooter className="flex flex-wrap justify-center gap-2 pt-0">
          {!isNotFound && <Button variant="outlined" onClick={() => window.location.reload()}>Recargar</Button>}
          <ButtonLink to="/" variant="red">Volver a Inicio</ButtonLink>
        </CardFooter>
      </Card>
    </main>
  );
};
