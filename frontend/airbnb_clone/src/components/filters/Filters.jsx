import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFilter } from "@fortawesome/free-solid-svg-icons";
import { Button } from "@material-tailwind/react";
import { OnDemandDialog } from "../shared/OnDemandDialog";

const loadDialog = () => import("./FiltersDialog").then((file) => file.FiltersDialog);

/** Botón y diálogo de filtros. */
export const Filters = () => {
    const [open, setOpen] = useState(false);
    const close = () => setOpen(false);

    return (
        <>
            <Button onClick={() => setOpen(true)} variant="outlined" className="shrink-0 px-4 md:w-32 h-16 text-xs sm:text-sm flex flex-col md:flex-row items-center justify-center gap-2">
                <FontAwesomeIcon icon={faFilter}/>
                Filtrar
            </Button>
            <OnDemandDialog load={loadDialog} open={open} onClose={close} onCancel={close}/>
        </>
    );
};
