import { Button, Card, CardBody, CardFooter, Typography } from "@material-tailwind/react";
import { isRouteErrorResponse, useRouteError } from "react-router-dom";
import errorImage from "../../assets/error.svg";
import { useTitle } from "../../hooks/useTitle";
import { Footer } from "../footer";
import { ButtonLink, Logo } from "../shared";

export const ErrorPage = () => {
  const error = useRouteError();
  const isNotFound = isRouteErrorResponse(error) && error.status === 404;
  const title = isNotFound ? "No encontramos esta página" : "Algo salió mal";
  useTitle(title);

  return (
    <div className="flex min-h-screen flex-col">
      <main className="box-border flex w-full flex-1 flex-col items-center p-4 md:p-14">
        <Card className="w-full max-w-lg items-center p-4 text-center">
          <Logo />
          <img src={errorImage} alt="" className="mt-4 w-full rounded-lg" />
          <CardBody>
            <Typography variant="h1" color="blue-gray" className="mb-2 text-xl">
              {title}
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
      <Footer />
    </div>
  );
};
