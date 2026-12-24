import { useEffect, useState } from "react";
import { getPrivatePhoto } from "../../../services/apiRequests";
import { IS_DEMO, getImageUrl } from "../../../services/config";

/** Un <img> no puede mandar el token: la foto se pide aparte y se muestra desde la memoria. */
const PrivatePhoto = ({ id, alt, ...props }) => {
  const [url, setUrl] = useState();

  useEffect(() => {
    let objectUrl;
    let discarded = false;
    getPrivatePhoto(id).then((photo) => {
      if (discarded) return;
      objectUrl = URL.createObjectURL(photo);
      setUrl(objectUrl);
    }).catch(() => {
      // Como con cualquier foto que no carga, queda el texto alternativo.
    });
    return () => {
      discarded = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setUrl(undefined);
    };
  }, [id]);

  return <img {...props} src={url} alt={alt} />;
};

/** Foto de una propiedad. Las de una inactiva solo las ven su dueño, un ADMIN y quien tiene un viaje ahí. */
export const PropertyPhoto = ({ id, active = true, alt, ...props }) => (
  active || IS_DEMO
    ? <img {...props} src={getImageUrl(id)} alt={alt} />
    : <PrivatePhoto {...props} id={id} alt={alt} />
);
