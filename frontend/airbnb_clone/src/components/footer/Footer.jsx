const REPOSITORY_URL = "https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react";

export const Footer = () => (
  <footer className="mt-12 border-t border-gray-300 bg-gray-50 px-4 py-6 text-sm text-gray-800 sm:px-8">
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <p>Clonair es un proyecto de portfolio, sin fines comerciales ni relación con Airbnb.</p>
      <ul className="flex flex-wrap gap-x-6 gap-y-2 underline">
        <li><a href={REPOSITORY_URL}>Código en GitHub</a></li>
        <li><a href={`${REPOSITORY_URL}#equipo`}>Equipo de No Country</a></li>
      </ul>
    </div>
  </footer>
);
